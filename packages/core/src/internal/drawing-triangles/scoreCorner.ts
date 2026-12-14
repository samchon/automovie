/*
 * Rank a corner: `-1` reflex or straight, `0` covered, else its turn.
 */
export function scoreCorner(turn: number, cover: number): number {
  return turn <= 0 ? -1 : cover > 0 ? 0 : turn;
}
