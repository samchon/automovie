import type {
  IAutoMovieModelGapRequest,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { placeSeparationPart } from "../shape-separation/placeSeparationPart";
import { separateCores } from "../shape-separation/separateCores";
import type { IModelRecord } from "./IModelRecord";
import type { IPlacedCore } from "./IPlacedCore";
import type { ModelIssues } from "./ModelIssues";
import type { poseModel } from "./poseModel";
import { posedCores } from "./posedCores";
import type { prepareModelCores } from "./prepareModelCores";
import { touchDistance } from "./touchDistance";

/**
 * Measure the least clearance between two sets of posed parts, or zero where any two of
 * them meet. A part that has nothing to measure is told and left out.
 */
export function modelGap(
  record: IModelRecord,
  cores: ReturnType<typeof prepareModelCores>,
  posed: ReturnType<ReturnType<typeof poseModel>>,
  request: IAutoMovieModelGapRequest,
  issues: ModelIssues,
  partIndex?: ReadonlyMap<string, number>,
  featureIndex?: ReadonlyMap<string, readonly string[]>,
): number {
  const from: readonly IPlacedCore[] = solids("from");
  const to: readonly IPlacedCore[] = solids("to");
  if (!from.length || !to.length)
    throw new RangeError("No clearance could be measured between the two sets of parts");
  const work: ISeparationWorkspace = createSeparationWorkspace(
    [...from, ...to].map(({ core }) => core),
  );
  const found: ISeparation = createSeparation();
  const fromCount: number = from.length;
  const toCount: number = to.length;
  const pairCount: number = fromCount * toCount;
  let least: number = Infinity;

  if (pairCount <= 4) {
    for (const a of from) for (const b of to) {
      if (
        !separateCores(a.core, a.place, 0, b.core, b.place, 0, least, work, found)
      )
        continue;
      if (found.distance <= touchDistance(a, b)) return 0;
      least = found.distance;
    }
    return least;
  }

  const fromCentres: Float64Array = new Float64Array(3 * fromCount);
  const fromReach: Float64Array = new Float64Array(fromCount);
  const fromErr: Float64Array = new Float64Array(fromCount);
  for (let i: number = 0; i < fromCount; ++i) {
    const { core, place }: IPlacedCore = from[i]!;
    placeSeparationPart(place, 0, core.centre, fromCentres, 3 * i);
    const reach: number = core.reach;
    fromReach[i] = reach;
    const size: number =
      Math.abs(place[0]!) +
      Math.abs(place[1]!) +
      Math.abs(place[2]!) +
      Math.abs(core.centre[0]!) +
      Math.abs(core.centre[1]!) +
      Math.abs(core.centre[2]!) +
      reach;
    fromErr[i] = 64 * (Number.EPSILON * size + Number.MIN_VALUE);
  }
  const toCentres: Float64Array = new Float64Array(3 * toCount);
  const toReach: Float64Array = new Float64Array(toCount);
  const toErr: Float64Array = new Float64Array(toCount);
  for (let j: number = 0; j < toCount; ++j) {
    const { core, place }: IPlacedCore = to[j]!;
    placeSeparationPart(place, 0, core.centre, toCentres, 3 * j);
    const reach: number = core.reach;
    toReach[j] = reach;
    const size: number =
      Math.abs(place[0]!) +
      Math.abs(place[1]!) +
      Math.abs(place[2]!) +
      Math.abs(core.centre[0]!) +
      Math.abs(core.centre[1]!) +
      Math.abs(core.centre[2]!) +
      reach;
    toErr[j] = 64 * (Number.EPSILON * size + Number.MIN_VALUE);
  }

  const pairA: Int32Array = new Int32Array(pairCount);
  const pairB: Int32Array = new Int32Array(pairCount);
  const pairLower: Float64Array = new Float64Array(pairCount);
  const order: Int32Array = new Int32Array(pairCount);
  let write: number = 0;
  for (let i: number = 0; i < fromCount; ++i) {
    const ax: number = fromCentres[3 * i]!;
    const ay: number = fromCentres[3 * i + 1]!;
    const az: number = fromCentres[3 * i + 2]!;
    const ar: number = fromReach[i]!;
    const ae: number = fromErr[i]!;
    for (let j: number = 0; j < toCount; ++j) {
      const dist: number = hypotBinary64(
        ax - toCentres[3 * j]!,
        ay - toCentres[3 * j + 1]!,
        az - toCentres[3 * j + 2]!,
      );
      const raw: number = dist - ar - toReach[j]! - ae - toErr[j]!;
      pairA[write] = i;
      pairB[write] = j;
      pairLower[write] = Number.isNaN(raw) ? -Infinity : raw;
      order[write] = write;
      ++write;
    }
  }
  order.sort((u: number, v: number): number => {
    const a: number = pairLower[u]!;
    const b: number = pairLower[v]!;
    return a < b ? -1 : a > b ? 1 : 0;
  });

  for (let k: number = 0; k < pairCount; ++k) {
    const idx: number = order[k]!;
    if (pairLower[idx]! > least) break;
    const a: IPlacedCore = from[pairA[idx]!]!;
    const b: IPlacedCore = to[pairB[idx]!]!;
    if (
      !separateCores(a.core, a.place, 0, b.core, b.place, 0, least, work, found)
    )
      continue;
    if (found.distance <= touchDistance(a, b)) return 0;
    least = found.distance;
  }
  return least;

  function solids(side: "from" | "to"): readonly IPlacedCore[] {
    const ids: readonly string[] = request[side];
    return posedCores(
      record,
      cores,
      posed,
      ids,
      (reason, id) =>
        issues.tell(
          "model.reader",
          "reference",
          ids.includes(id) ? [side, ids.indexOf(id)] : [side],
          reason,
          id,
        ),
      issues,
      partIndex,
      featureIndex,
    );
  }
}
