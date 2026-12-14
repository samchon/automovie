/** The fractional part of a count of turns, in [0, 1). */
export function wrapTurns(turns: number): number {
  return turns - Math.floor(turns);
}
