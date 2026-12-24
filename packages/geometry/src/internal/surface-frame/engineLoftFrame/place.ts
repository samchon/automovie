import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";


/** Place planar coordinates `x`, `z` in millimetres as a world point. */
export function place(
  frame: IAutoMovieLoftSectionFrame,
  x: number,
  z: number,
): [number, number, number] {
  return [
    frame.origin[0] + x * frame.u[0] + z * frame.v[0],
    frame.origin[1] + x * frame.u[1] + z * frame.v[1],
    frame.origin[2] + x * frame.u[2] + z * frame.v[2],
  ];
}
