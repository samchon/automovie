import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

/**
 * The unit direction across the plate, the third axis of its frame.
 *
 * @param input The plate's inputs.
 */
export function humanNailPlateAcross(
  input: IAutoMovieHumanNailPlate.IInput,
): AutoMovieVector3Tuple {
  const a: [number, number, number] = input.normal;
  const b: [number, number, number] = input.along;
  const c: [number, number, number] = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const l: number = Math.hypot(c[0], c[1], c[2]);
  if (!(l > 0 && Number.isFinite(l)))
    throw new Error("nail plate requires a finite nonzero transverse axis");
  return [c[0] / l, c[1] / l, c[2] / l];
}
