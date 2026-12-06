import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

/** Bind a support impulse cap to the substep. */
export function prepareXpbdSupportRoom(
  h: number,
): (input: AutoMovieEngineXpbdArticulation.IRoomInput) => number {
  return (input) => Math.max(0, Math.max(0, input.force) * h - input.given);
}
