import { type AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMoviePlanContourWalks64Plans,
} from "../../../geometry/curve/IAutoMoviePlanContourWalks64Plans";
import type {
  IAutoMoviePlanContourWalks64Ring,
} from "../../../geometry/curve/IAutoMoviePlanContourWalks64Ring";
import { AutoMovieGeometryContourSlit64 } from "../../../geometry/surface/AutoMovieGeometryContourSlit64";
import type { IPathTree } from "../../path-tree/IPathTree";
import { pathNode } from "../../path-tree/pathNode";
import { pathValue } from "../../path-tree/pathValue";

/**
 * Freeze branch slit choices and expand them through shared refinements.
 *
 * Every prepare call must finish before the first resolve. Ring order and point
 * identities stay fixed.
 */
export function planContourWalks64<R extends IAutoMoviePlanContourWalks64Ring>(
  owner: (point: AutoMovieVector3Tuple) => R | undefined,
  identity: (point: AutoMovieVector3Tuple) => string | undefined,
  inserted: (
    point: AutoMovieVector3Tuple,
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    t: number,
  ) => void,
): IAutoMoviePlanContourWalks64Plans<R> {
  /** Prepared walks by the ids of their rings in order. */
  const walks: IPathTree<string, AutoMovieVector3Tuple[]> = { next: new Map() };
  const indices: Map<R, Map<string, number>> = new Map();
  let resolving: boolean = false;
  function names(rings: R[], selection: number[]): string[] {
    return selection.map((index: number): string => rings[index].id);
  }
  function prepare(rings: R[], selection: number[]): void {
    if (resolving)
      throw new Error("Contour walk preparation followed surface resolution");
    if (selection.length < 2) return;
    const node = pathNode(walks, names(rings, selection));
    if (node.value) return;
    let points: AutoMovieVector3Tuple[] = rings[selection[0]!]!.points;
    for (let i: number = 1; i < selection.length; i++)
      points = AutoMovieGeometryContourSlit64.join(
        points,
        rings[selection[i]!]!.points,
        inserted,
      );
    node.value = points;
  }
  function resolve(rings: R[], selection: number[]): AutoMovieVector3Tuple[] {
    if (selection.length === 1) {
      resolving = true;
      return rings[selection[0]!]!.points;
    }
    const walk: AutoMovieVector3Tuple[] | undefined =
      selection.length === 0
        ? undefined
        : pathValue(walks, names(rings, selection));
    if (!walk)
      throw new Error("Branch contour walk was not prepared before emission");
    resolving = true;
    const output: AutoMovieVector3Tuple[] = [];
    for (let i: number = 0; i < walk.length; i++) {
      const p: AutoMovieVector3Tuple = walk[i]!;
      const q: AutoMovieVector3Tuple = walk[(i + 1) % walk.length]!;
      const ring: R | undefined = owner(p);
      output.push(p);
      if (!ring || owner(q) !== ring) continue;
      const idP: string | undefined = identity(p);
      const idQ: string | undefined = identity(q);
      if (idP === idQ) continue;
      let lookup: Map<string, number> | undefined = indices.get(ring);
      if (lookup === undefined) {
        lookup = new Map<string, number>();
        const ringPoints: AutoMovieVector3Tuple[] = ring.points;
        for (let idx: number = 0; idx < ringPoints.length; ++idx) {
          const key: string | undefined = identity(ringPoints[idx]!);
          if (key === undefined)
            throw new Error("Refined contour point has no sheet identity");
          lookup.set(key, idx);
        }
        indices.set(ring, lookup);
      }
      const start: number | undefined =
        idP === undefined ? undefined : lookup.get(idP);
      const end: number | undefined =
        idQ === undefined ? undefined : lookup.get(idQ);
      if (start === undefined || end === undefined)
        throw new Error(
          "Prepared slit endpoint left its shared generating contour",
        );
      for (
        let j: number = (start + 1) % ring.points.length;
        j !== end;
        j = (j + 1) % ring.points.length
      )
        output.push(ring.points[j]!);
    }
    return output;
  }
  return { prepare, resolve };
}
