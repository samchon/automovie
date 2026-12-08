import type { IBilinearPoint } from "./IBilinearPoint";

/**
 * The closest reference points of one feasible orthogonal-family line, null
 * where a turn index is unrepresentable.
 */
export type IBilinearFamilyReader = (
  anchorX: number,
  anchorY: number,
  phase: number,
) => readonly IBilinearPoint[] | null;
