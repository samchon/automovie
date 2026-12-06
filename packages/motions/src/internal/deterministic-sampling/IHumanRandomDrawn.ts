import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

/**
 * A drawn number, and the generator advanced.
 */
export interface IHumanRandomDrawn {
  value: number;
  state: IHumanRandomSeedsState;
}
