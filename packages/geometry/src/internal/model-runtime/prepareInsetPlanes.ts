import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cutLoopBehind } from "./cutLoopBehind";

/** One signed distance and polygon clipper per displaced face, shared by all other faces. */
export function prepareInsetPlanes(
  { faces }: Pick<IAutoMoviePhysicalHullFaces.IHull, "faces">,
  wall: number,
): {
  planes: Float64Array;
  beside: ReadonlyMap<IAutoMovieVector3, readonly number[]>;
  heights: readonly ((point: IAutoMovieVector3) => number)[];
  clip: readonly ((loop: readonly IAutoMovieVector3[]) => IAutoMovieVector3[])[];
} {
  const planes: Float64Array = new Float64Array(4 * faces.length);
  const beside: Map<IAutoMovieVector3, number[]> = new Map();
  for (const [i, { normal, offset, loop }] of faces.entries()) {
    planes.set([normal.x, normal.y, normal.z, offset - wall], 4 * i);
    for (const corner of loop) {
      const around: number[] | undefined = beside.get(corner);
      if (around) around.push(i);
      else beside.set(corner, [i]);
    }
  }
  const heights = faces.map((_, i) => {
    const o = 4 * i;
    return (point: IAutoMovieVector3): number =>
      planes[o]! * point.x + planes[o + 1]! * point.y + planes[o + 2]! * point.z - planes[o + 3]!;
  });
  return {
    planes,
    beside,
    heights,
    clip: heights.map(
      (height) => (loop: readonly IAutoMovieVector3[]): IAutoMovieVector3[] =>
        cutLoopBehind(loop, height),
    ),
  };
}
