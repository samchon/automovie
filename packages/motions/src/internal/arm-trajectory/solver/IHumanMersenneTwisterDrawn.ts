import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";

/**
 * A drawn number, and the generator advanced.
 */
export interface IHumanMersenneTwisterDrawn {
  value: number;
  state: IHumanMersenneTwisterState;
}
