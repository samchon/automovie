import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";

/** Bind a support impulse cap to the substep. */
export function prepareXpbdSupportRoom(
  h: number,
): (input: AutoMovieCoreXpbdArticulation.IRoomInput) => number {
  return (input) => Math.max(0, Math.max(0, input.force) * h - input.given);
}
