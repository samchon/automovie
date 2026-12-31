import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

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
 * @param inPlace Whether this is the last use of a private tissue buffer.
 * @returns Faded factors, copied unless the caller releases the original.
 */
export function fadeHumanSclera(
  tint: Float32Array, size: number, scale: number, equator: number, wall: readonly number[],
  inPlace: boolean = false,
): Float32Array {
  const out: Float32Array = inPlace ? tint : Float32Array.from(tint);
  const from: number = FROM * equator;
  for (let y: number = 0, i: number = 0; y < size; ++y) {
    const up: number = y + 0.5 - size / 2;
    for (let x: number = 0; x < size; ++x, i += 3) {
      const aside: number = x + 0.5 - size / 2;
      const r: number = scale * Math.sqrt(aside * aside + up * up);
      if (r <= from) continue;
      const share: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(from, equator, r);
      for (let c: number = 0; c < 3; ++c)
        out[i +
        c] = tint[i +
        c]! + (wall[c]! -
        tint[i +
        c]!) * share;
    }
  }
  return out;
}

/** ESTIMATE: share of the globe's radius at which the vessels begin to fade, 60 degrees from the gaze. */
const FROM: number = 0.87;
