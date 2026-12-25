import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";
import type { ISolidGap } from "./ISolidGap";
import { bodyOfSolid } from "./bodyOfSolid";
import { moveFrameColumns } from "./moveFrameColumns";

/**
 * Read some pairs of solids at one pose with the change of each distance.
 *
 * The nearest points `A` and `B` are fixed in their links for the length of one step, so with
 * the direction `n` from `a` to `b` a distance changes by `n . (vB - vA)`. A pair whose body has
 * no pose is left out and told, and so is one without a distance.
 *
 * @param numbers The pairs, by their number in the solids.
 * @param near Metres beside its gap beyond which a pair is only bounded, or `null` when every
 *   distance is wanted.
 */
export function readSolids(
  scene: IMeasuringScene,
  { bodies, first, pairs }: AutoMovieKinematicsStatementMeasuring.ISolids,
  numbers: readonly number[],
  near: number | null,
  findings: StagedFinding[],
): readonly ISolidGap[] {
  const places: Float64Array = new Float64Array(7 * bodies.links.length);
  first.forEach((start: number, body: number): void => {
    const swept = scene.placing.links[body];
    if (start >= 0 && swept) places.set(swept.frames, 7 * start);
  });
  const moved: Map<number, IMovedFrame> = new Map();
  const placed: readonly number[] = numbers.filter((
    number: number,
  ): boolean => {
    const { pair } = pairs[number]!;
    return [pair.a, pair.b].every((solid: number): boolean => {
      if (moved.has(solid)) return true;
      const body: number = bodyOfSolid(first, solid);
      if (body < 0 || !scene.placing.links[body]) {
        findings.push(...refuseWay(
          "AutoMovieKinematicsStatementMeasuring.measure",
          {
            kind: "missing", value: solid, expected: "The pose of both bodies of a pair",
            reason: `Pair ${number} of the solids names link ${solid}, and its body has no pose at this moment.`,
            fix: "Place that body first, or leave the pair out while it is absent.",
          },
          ["solids", "pairs", number],
        ).errors);
        return false;
      }
      const frame: IAutoMovieResolvedFrameFixed = {
        type: "fixed", body, link: solid - first[body]!, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      };
      const there: IMovedFrame | null = takeStaged(moveFrameColumns(scene, frame), findings);
      if (there !== null) moved.set(solid, there);
      return there !== null;
    });
  });

  // Deduplicate identical directed `(type, a, b, gap)` clearance reads and scatter results in original order.
  const uniquePairs: AutoMoviePhysicsClearanceReading.IProps["pairs"][number][] = [];
  const keyToUnique: Map<string, number> = new Map();
  const placedToUnique: Int32Array = new Int32Array(placed.length);
  for (let i: number = 0; i < placed.length; ++i) {
    const p = pairs[placed[i]!]!.pair;
    const key: string = `${p.type}:${p.a}:${p.b}:${p.gap}`;
    let u: number | undefined = keyToUnique.get(key);
    if (u === undefined) {
      u = uniquePairs.length;
      keyToUnique.set(key, u);
      uniquePairs.push(p);
    }
    placedToUnique[i] = u;
  }
  const readUnique: readonly (AutoMoviePhysicsClearanceReading.IReading | null)[] = takeStaged(
    AutoMoviePhysicsClearanceReading.read({
      bodies,
      places,
      pairs: uniquePairs,
      ...(near === null ? {} : { near }),
    }),
    findings,
  );
  const count: number = scene.width + 1;
  const uniqueGaps: (Omit<ISolidGap, "pair"> | null)[] = readUnique.map(
    (reading, u: number): Omit<ISolidGap, "pair"> | null => {
      if (reading === null) return null;
      const { distance, exact, pointA, pointB, normal } = reading;
      const { a: linkA, b: linkB } = uniquePairs[u]!;
      const change: Float64Array = new Float64Array(count);
      const add = (
        { at, columns }: IMovedFrame,
        point: IAutoMovieVector3,
        sign: 1 | -1,
      ): void => {
        const [x, y, z] = [point.x - at.position.x, point.y - at.position.y, point.z - at.position.z];
        const pull: readonly number[] = [
          normal.x, normal.y, normal.z, y * normal.z - z * normal.y, z * normal.x - x * normal.z, x * normal.y - y * normal.x,
        ];
        for (let column: number = 0; column < count; ++column)
          for (const [row, factor] of pull.entries())
            change[column] = change[column]! + sign * factor * columns[count * row + column]!;
      };
      const [a, b] = [moved.get(linkA)!, moved.get(linkB)!];
      add(b, pointB, 1);
      add(a, pointA, -1);
      return { distance, exact, change, drifts: a.drifts && b.drifts };
    },
  );
  const out: ISolidGap[] = [];
  for (let index: number = 0; index < placed.length; ++index) {
    const gap = uniqueGaps[placedToUnique[index]!] ?? null;
    if (gap === null) continue;
    out.push({ pair: placed[index]!, ...gap });
  }
  return out;
}
