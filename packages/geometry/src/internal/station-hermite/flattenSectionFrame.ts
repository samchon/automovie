import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";


/** A plane, or a plane derivative, as nine fresh `[origin, u, v]` numbers. */
export function flattenSectionFrame(
  frame: IAutoMovieLoftSectionFrame,
): number[] {
  const { origin, u, v } = frame;
  return [origin[0], origin[1], origin[2], u[0], u[1], u[2], v[0], v[1], v[2]];
}
