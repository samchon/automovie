import type { IAutoMovieTransform } from "@automovie/interface";

/** Write a place and turn as the seven numbers that a separation reads. */
export function packPlace(
  { translation: { x, y, z }, rotation }: Pick<IAutoMovieTransform, "translation" | "rotation">,
): Float64Array {
  return Float64Array.of(
    x,
    y,
    z,
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
  );
}
