import type { ISpeedLine } from "./ISpeedLine";

/** Controllable squared speeds and the bounds on their successors. */
export interface ISpeedStage {
  readonly low: number;
  readonly high: number;
  readonly lower: readonly ISpeedLine[];
  readonly upper: readonly ISpeedLine[];
}
