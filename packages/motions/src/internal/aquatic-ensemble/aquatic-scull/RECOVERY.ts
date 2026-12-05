import type { Segment } from "./Segment";
import type { IWindow } from "./IWindow";

/**
 * Each segment's window of the recovery, shares of it (provisional).
 */
export const RECOVERY: Readonly<Record<Segment, IWindow>> = {
  arms: { start: 0, end: 0.4 },
  trunk: { start: 0.1, end: 0.6 },
  legs: { start: 0.43, end: 1 },
};
