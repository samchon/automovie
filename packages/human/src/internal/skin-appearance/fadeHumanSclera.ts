import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

/**
 * Fade the tissue over the white of an eye into the wall behind the lids.
 *
 * The conjunctiva leaves the globe near its equator and goes on over the wall without an
 * edge. The wall has one colour, so vessels that ran up to the end of the globe would
 * draw that end.
 *
 * @param tint Linear factors of `tintHumanSclera`.
 * @param size Its image edge, pixels.
 * @param scale Iris radii per pixel.
 * @param equator Radius of the globe, iris radii.
 * @param wall Factors of the wall (`measureHumanConjunctiva`).
 * @returns Factors of their own, those of the wall from the equator on.
 */
export function fadeHumanSclera(
  tint: Float32Array, size: number, scale: number, equator: number, wall: readonly number[],
): Float32Array {
  return tint.map((value: number, i: number): number => {
    const pixel: number = Math.floor(i / 3);
    const r: number = scale * Math.hypot(pixel % size + 0.5 - size / 2, Math.floor(pixel / size) + 0.5 - size / 2);
    return value + (wall[i % 3]! - value) * U.smoothstepBetween(FROM * equator, equator, r);
  });
}

/** ESTIMATE: share of the globe's radius at which the vessels begin to fade, 60 degrees from the gaze. */
const FROM: number = 0.87;
