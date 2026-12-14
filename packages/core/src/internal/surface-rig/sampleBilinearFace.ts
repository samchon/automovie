import type { IFacePoint } from "./IFacePoint";

/** Read one axis of a bilinear quad at local `u`, `v`. */
export function sampleBilinearFace(
  c: readonly IFacePoint[],
  axis: keyof IFacePoint,
  u: number,
  v: number,
): number {
  return (
    (1 - u) * (1 - v) * c[0]![axis] +
    u * (1 - v) * c[1]![axis] +
    u * v * c[2]![axis] +
    (1 - u) * v * c[3]![axis]
  );
}
