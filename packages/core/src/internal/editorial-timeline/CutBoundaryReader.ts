import type { CutBoundary } from "./CutBoundary";

/**
 * Read one prepared clip list at a shot-local second; the outgoing side also
 * marks channels whose inclusive sample is not a left limit.
 */
export type CutBoundaryReader = (
  time: number,
  outgoing: boolean,
) => CutBoundary;
