import type { InchwormLimb } from "../InchwormLimb";

/**
 * One limb's step of the walk: its count, its length along the heading and
 * the event its stance names.
 */
export type IWalkStep = {
  limb: InchwormLimb;
  n: number;
  length: number;
  event: string | undefined;
};
