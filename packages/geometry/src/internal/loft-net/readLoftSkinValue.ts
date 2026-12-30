import type { ILoftPlace } from "./ILoftPlace";

/** Interpolate a skin field on the projected triangle. A bare target keeps the saved value. */
export function readLoftSkinValue(
  values: Float64Array | undefined, { shares, vertices }: ILoftPlace, saved: number,
): number {
  if (!values) return saved;
  return shares[0] * values[vertices[0]]! +
    shares[1] * values[vertices[1]]! +
    shares[2] * values[vertices[2]]!;
}
