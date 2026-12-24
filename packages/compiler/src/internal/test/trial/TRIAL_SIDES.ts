import type { TrialSide } from "./TrialSide";

/** Both sides with the sign of their X. */
export const TRIAL_SIDES: readonly { readonly side: TrialSide; readonly sign: number }[] = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
];
