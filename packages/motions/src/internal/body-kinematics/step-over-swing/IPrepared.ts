import type { Swing as StepOverSwingSwing } from "./Swing";

/** The fixed trail touchdown pitch and both swings' posture correction. */
export interface IPrepared {
  touchdown: number;
  correct: StepOverSwingSwing;
}
