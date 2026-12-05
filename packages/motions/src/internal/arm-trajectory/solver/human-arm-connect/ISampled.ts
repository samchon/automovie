import type { IHumanMersenneTwisterState } from "../IHumanMersenneTwisterState";

/**
 * A uniform sample and the generator advanced past its draws.
 */
export interface ISampled {
  sample: number[];
  state: IHumanMersenneTwisterState;
}
