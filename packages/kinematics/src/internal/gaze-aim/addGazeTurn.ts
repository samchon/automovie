/*
 * Add a turn to an authored angle, keeping `null` (at rest) for no turn.
 */
export function addGazeTurn(angle: number | null, turn: number): number | null {
  return angle === null && turn === 0 ? null : (angle ?? 0) + turn;
}
