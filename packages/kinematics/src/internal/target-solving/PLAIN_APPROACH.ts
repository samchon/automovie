import type { IApproach } from "./IApproach";

/** The approach that nobody states, and what one that is stated leaves open. */
export const PLAIN_APPROACH: IApproach = {
  from: null,
  pace: { peak: 1 / 2, passes: null },
  overlap: 0.2,
  own: [],
};
