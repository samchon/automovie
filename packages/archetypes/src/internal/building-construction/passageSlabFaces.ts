import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Construct oppositely wound caps and four planar exterior faces.
 */
export function passageSlabFaces(
  top: readonly IAutoMovieVector3[],
  depth: number,
  floor: number | undefined,
): IAutoMovieVector3[][] {
  const bottom: IAutoMovieVector3[] = top.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      ...point,
      y: floor ?? point.y - depth,
    }),
  );
  const faces: IAutoMovieVector3[][] = [[...top], bottom.slice().reverse()];
  for (let index: number = 0; index < top.length; ++index) {
    const next: number = (index + 1) % top.length;
    faces.push([top[index]!, bottom[index]!, bottom[next]!, top[next]!]);
  }
  return faces;
}
