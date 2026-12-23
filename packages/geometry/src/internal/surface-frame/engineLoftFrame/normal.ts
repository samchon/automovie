import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";


/** Normal `v × u` of a frame's basis, up for `horizontal`. */
export function normal(
  frame: IAutoMovieLoftSectionFrame,
): [number, number, number] {
  return [
    frame.v[1] * frame.u[2] - frame.v[2] * frame.u[1],
    frame.v[2] * frame.u[0] - frame.v[0] * frame.u[2],
    frame.v[0] * frame.u[1] - frame.v[1] * frame.u[0],
  ];
}
