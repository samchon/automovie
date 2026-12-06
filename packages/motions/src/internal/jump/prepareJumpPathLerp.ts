import type { IAutoMovieVector3 } from "@automovie/interface";

/** Bind the start of a straight interpolation. */
export function prepareJumpPathLerp(
  a: IAutoMovieVector3,
): (b: IAutoMovieVector3, ratio: number) => IAutoMovieVector3 {
  const { x, y, z }: IAutoMovieVector3 = a;
  return (b: IAutoMovieVector3, ratio: number): IAutoMovieVector3 => ({
    x: x + (b.x - x) * ratio,
    y: y + (b.y - y) * ratio,
    z: z + (b.z - z) * ratio,
  });
}
