import type { IHumanArmPathSmoothingSpace } from "../IHumanArmPathSmoothingSpace";
import type { IHumanMersenneTwisterState } from "../IHumanMersenneTwisterState";

import type { ISampled as IHumanArmConnectSampled } from "./ISampled";

/**
 * The compound space as the planner reads it.
 */
export interface ISpace extends IHumanArmPathSmoothingSpace {
  /**
   * A uniform sample (`CompoundStateSampler::sampleUniform`).
   */
  sample: (rng: IHumanMersenneTwisterState) => IHumanArmConnectSampled;

  /**
   * Whether a state is valid (`StateValidityChecker::isValid`).
   */
  valid: (q: readonly number[]) => boolean;

  /**
   * A tree's step (`maxDistance_`).
   */
  range: number;

  /**
   * The time coordinate's bounds, the start's and the goal's.
   */
  time: [number, number];

  /**
   * The joint coordinates' count; the time coordinate's index.
   */
  dims: number;

  /**
   * Each joint coordinate's velocity limit, coordinate units per unit of the
   * time coordinate.
   */
  velocities: number[];
}
