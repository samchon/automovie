import type { ICandidate } from "./ICandidate";

/*
 * Whether a candidate wins over the current choice: a smaller key, then a
 * walkable surface over a piece, then the lesser id.
 */
export function precedes(
  candidate: ICandidate,
  current: ICandidate,
  key: number,
  currentKey: number,
): boolean {
  if (key !== currentKey) return key < currentKey;
  if (candidate.surface !== current.surface) return candidate.surface;
  return candidate.id < current.id;
}
