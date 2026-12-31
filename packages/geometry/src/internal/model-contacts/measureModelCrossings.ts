import type {
  IAutoMovieMeasureModelCrossings,
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
  IAutoMovieModel,
  IAutoMovieModelCrossing,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieGeometryMeshCrossingQuery } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import * as AutoMovieGeometryPrimitiveMeshingOperations from "../../operations/AutoMovieGeometryPrimitiveMeshingOperations";
import { modelPartMatrices } from "../model-parts/modelPartMatrices";
import { placeModelPartMesh } from "../model-rest-geometry/placeModelPartMesh";
import type { IPlacedPart } from "./IPlacedPart";
import { bounds } from "./bounds";
import { sweepSpread } from "./sweepSpread";

const realizeGeometry = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry;

export function measureModelCrossings(
  model: IAutoMovieModel,
  options: IAutoMovieMeasureModelCrossings.IOptions = {},
): IAutoMovieModelCrossing[] {
  const matrices: Map<IAutoMovieModelPart, number[] | null> =
    modelPartMatrices(model);
  const parts: IPlacedPart[] = [];
  for (const part of model.parts) {
    if (part.geometry.type !== "mesh" && part.geometry.type !== "bicubic-atlas")
      continue;
    const mesh: IAutoMovieMesh = placeModelPartMesh(
      realizeGeometry(part.geometry, "complete").mesh,
      matrices.get(part) ?? null,
      `model crossing part "${part.id}"`,
    );
    parts.push({ id: part.id, mesh, ...bounds(mesh) });
  }
  const queries: (AutoMovieGeometryMeshCrossingQuery | undefined)[] = new Array(
    parts.length,
  );
  const queryOf = (index: number): AutoMovieGeometryMeshCrossingQuery =>
    (queries[index] ??= AutoMovieGeometryMeshCrossingQuery.prepare(
      parts[index]!.mesh,
    ));
  const candidates: (number[] | undefined)[] = new Array<number[] | undefined>(
    parts.length,
  );
  if (parts.length > 1) {
    const sweepable: number[] = [];
    let minL0: number = Infinity;
    let maxL0: number = -Infinity;
    let ext0: number = 0;
    let minL1: number = Infinity;
    let maxL1: number = -Infinity;
    let ext1: number = 0;
    let minL2: number = Infinity;
    let maxL2: number = -Infinity;
    let ext2: number = 0;
    for (let i: number = 0; i < parts.length; ++i) {
      const p: IPlacedPart = parts[i]!;
      const l0: number = p.low[0]!;
      const h0: number = p.high[0]!;
      const l1: number = p.low[1]!;
      const h1: number = p.high[1]!;
      const l2: number = p.low[2]!;
      const h2: number = p.high[2]!;
      if (l0 > h0 || l1 > h1 || l2 > h2) continue;
      sweepable.push(i);
      if (l0 < minL0) minL0 = l0;
      if (l0 > maxL0) maxL0 = l0;
      ext0 += h0 - l0;
      if (l1 < minL1) minL1 = l1;
      if (l1 > maxL1) maxL1 = l1;
      ext1 += h1 - l1;
      if (l2 < minL2) minL2 = l2;
      if (l2 > maxL2) maxL2 = l2;
      ext2 += h2 - l2;
    }
    const pushPair = (i: number, j: number): void => {
      const a: number = i < j ? i : j;
      const b: number = i < j ? j : i;
      const list: number[] | undefined = candidates[a];
      if (list === undefined) candidates[a] = [b];
      else list.push(b);
    };
    if (sweepable.length > 1) {
      const s0: number = sweepSpread(minL0, maxL0, ext0);
      const s1: number = sweepSpread(minL1, maxL1, ext1);
      const s2: number = sweepSpread(minL2, maxL2, ext2);
      const sweepAxis: number = s0 >= s1 ? (s0 >= s2 ? 0 : 2) : s1 >= s2 ? 1 : 2;
      const axis1: number = (sweepAxis + 1) % 3;
      const axis2: number = (sweepAxis + 2) % 3;
      sweepable.sort(
        (a: number, b: number): number =>
          parts[a]!.low[sweepAxis]! - parts[b]!.low[sweepAxis]! || a - b,
      );
      for (let a: number = 0; a < sweepable.length; ++a) {
        const i: number = sweepable[a]!;
        const here: IPlacedPart = parts[i]!;
        const highS: number = here.high[sweepAxis]!;
        const low1: number = here.low[axis1]!;
        const high1: number = here.high[axis1]!;
        const low2: number = here.low[axis2]!;
        const high2: number = here.high[axis2]!;
        for (let b: number = a + 1; b < sweepable.length; ++b) {
          const j: number = sweepable[b]!;
          const there: IPlacedPart = parts[j]!;
          if (there.low[sweepAxis]! > highS) break;
          if (
            high1 < there.low[axis1]! ||
            low1 > there.high[axis1]! ||
            high2 < there.low[axis2]! ||
            low2 > there.high[axis2]!
          )
            continue;
          pushPair(i, j);
        }
      }
    }
  }
  const contacts: IAutoMovieModelCrossing[] = [];
  for (let first: number = 0; first < parts.length; first++) {
    const here: IPlacedPart = parts[first]!;
    if (options.withinParts === true) {
      // Whether each crossed triangle is only overlapped in its plane. Every
      // triangle lies on itself, which is no crossing.
      const own: Map<number, boolean> = new Map();
      for (const { triangle, other, coplanar } of queryOf(first).measure(
        queryOf(first), { allPairs: true },
      ))
        if (triangle !== other)
          own.set(triangle, coplanar && own.get(triangle) !== false);
      if (own.size > 0) {
        let coplanarCount: number = 0;
        for (const onlyCoplanar of own.values())
          if (onlyCoplanar) ++coplanarCount;
        contacts.push({
          part: here.id,
          other: here.id,
          triangles: own.size,
          otherTriangles: own.size,
          coplanar: coplanarCount,
        });
      }
    }
    const seconds: number[] | undefined = candidates[first];
    if (seconds === undefined) continue;
    if (seconds.length > 1)
      seconds.sort((a: number, b: number): number => a - b);
    for (let s: number = 0; s < seconds.length; ++s) {
      const second: number = seconds[s]!;
      const there: IPlacedPart = parts[second]!;
      const thereQuery: AutoMovieGeometryMeshCrossingQuery = queryOf(second);
      const hereQuery: AutoMovieGeometryMeshCrossingQuery = queryOf(first);
      if (!thereQuery.crosses(hereQuery)) continue;
      const ours: IAutoMovieMeshCrossing[] = thereQuery.measure(hereQuery);
      const theirs: IAutoMovieMeshCrossing[] = hereQuery.measure(thereQuery);
      if (ours.length === 0 && theirs.length === 0) continue;
      let coplanarCount: number = 0;
      for (let k: number = 0; k < ours.length; ++k)
        if (ours[k]!.coplanar) ++coplanarCount;
      for (let k: number = 0; k < theirs.length; ++k)
        if (theirs[k]!.coplanar) ++coplanarCount;
      contacts.push({
        part: here.id,
        other: there.id,
        triangles: ours.length,
        otherTriangles: theirs.length,
        coplanar: coplanarCount,
      });
    }
  }
  return contacts;
}
