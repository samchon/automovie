import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";

/** An end of a chord along the curve parallel to an arch. */
export interface IHumanMouthArchPoint extends IHumanMouthArchStep {
  /** Lateral place on the arch itself, from which the inset leads here. */
  readonly origin: number;
}
