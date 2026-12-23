import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";


/**
 * Rotation matrix of a frame.
 *
 * Columns are `u`, `v × u` and `v`, the images of +X, +Y and +Z.
 */
export function matrix(frame: IAutoMovieLoftSectionFrame): number[][] {
  const u: [number, number, number] = frame.u;
  const v: [number, number, number] = frame.v;
  const w: [number, number, number] = [
    v[1] * u[2] - v[2] * u[1],
    v[2] * u[0] - v[0] * u[2],
    v[0] * u[1] - v[1] * u[0],
  ];
  return [
    [u[0], w[0], v[0]],
    [u[1], w[1], v[1]],
    [u[2], w[2], v[2]],
  ];
}
