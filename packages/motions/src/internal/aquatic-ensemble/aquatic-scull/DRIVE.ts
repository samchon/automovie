import type { Segment } from "./Segment";
import type { IWindow } from "./IWindow";

/**
 * Each segment's window of the drive, shares of it: the legs first, the trunk
 * swinging through the middle, and the arms straight until the legs are
 * nearly down, drawing only through the drive's last two-fifths
 * (provisional).
 */
export const DRIVE: Readonly<Record<Segment, IWindow>> = {
  legs: { start: 0, end: 0.75 },
  trunk: { start: 0.2, end: 0.9 },
  arms: { start: 0.6, end: 1 },
};
