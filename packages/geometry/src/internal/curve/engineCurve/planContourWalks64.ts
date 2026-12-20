import {
  type AutoMovieVector3Tuple,
  type IAutoMoviePlanContourWalks64Plans,
  type IAutoMoviePlanContourWalks64Ring,
} from "@automovie/interface";

import { AutoMovieGeometryContourSlit64 } from "../../../geometry/surface/AutoMovieGeometryContourSlit64";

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
  walks: ReadonlyMap<string, AutoMovieVector3Tuple[]>,
): IAutoMoviePlanContourWalks64Plans<R> {
  const indices: Map<R, Map<string, number>> = new Map();
  let resolving: boolean = false;
  function name(rings: R[], selection: number[]): string {
    return JSON.stringify(
      selection.map((index: number): string => rings[index].id),
    );
  }
  function prepare(
    rings: R[],
    selection: number[],
  ): ReturnType<IAutoMoviePlanContourWalks64Plans<R>["prepare"]> {
    if (resolving)
      throw new Error("Contour walk preparation followed surface resolution");
    if (selection.length < 2) return undefined;
    const key: string = name(rings, selection);
    if (walks.has(key)) return undefined;
    let points: AutoMovieVector3Tuple[] = [...rings[selection[0]].points];
    for (let i: number = 1; i < selection.length; i++)
      points = AutoMovieGeometryContourSlit64.join(
        [...points],
        [...rings[selection[i]].points],
        inserted,
      );
    return [key, points];
  }
  function resolve(rings: R[], selection: number[]): AutoMovieVector3Tuple[] {
    resolving = true;
    if (selection.length === 1) return rings[selection[0]].points;
    const walk: AutoMovieVector3Tuple[] | undefined = walks.get(
      name(rings, selection),
    );
    if (!walk)
      throw new Error("Branch contour walk was not prepared before emission");
    const output: AutoMovieVector3Tuple[] = [];
    for (let i: number = 0; i < walk.length; i++) {
      const p: AutoMovieVector3Tuple = walk[i];
      const q: AutoMovieVector3Tuple = walk[(i + 1) % walk.length];
      const ring: R | undefined = owner(p);
      output.push(p);
      if (!ring || owner(q) !== ring || identity(p) === identity(q)) continue;
      if (!indices.has(ring))
        indices.set(
          ring,
          new Map(
            ring.points.map(
              (
                point: AutoMovieVector3Tuple,
                index: number,
              ): [string, number] => {
                const key: string | undefined = identity(point);
                if (key === undefined)
                  throw new Error(
                    "Refined contour point has no sheet identity",
                  );
                return [key, index];
              },
            ),
          ),
        );
      const lookup: Map<string, number> = indices.get(ring)!;
      const start: number | undefined = lookup.get(identity(p)!);
      const end: number | undefined = lookup.get(identity(q)!);
      if (start === undefined || end === undefined)
        throw new Error(
          "Prepared slit endpoint left its shared generating contour",
        );
      for (
        let j: number = (start + 1) % ring.points.length;
        j !== end;
        j = (j + 1) % ring.points.length
      )
        output.push(ring.points[j]);
    }
    return output;
  }
  return { prepare, resolve };
}
