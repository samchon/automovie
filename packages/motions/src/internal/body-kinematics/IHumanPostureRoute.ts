import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { HumanLimbFitPolicy } from "../limb-chain-placement/HumanLimbFitPolicy";
import type { Assessment as HumanLimbPairAssessment } from "./human-limb-pair/Assessment";

/**
 * How a posture fit solves its limbs.
 */
export interface IHumanPostureRoute {
  /**
   * Whether the pose is one a base-free assembly just made, one clamped
   * record a rig bone, so the whole pose's admission has nothing to refuse
   * and is skipped; false when absent.
   */
  assembled?: boolean;

  /** Whether the binding makes the pose's joint records itself. */
  ownedPairJoints?: boolean;

  /**
   * The limb fits' solver policy: the ordinary fit, or an owned continuous
   * curve's current hinged correction; ordinary when absent.
   */
  policy?: HumanLimbFitPolicy;

  /**
   * Each limb's seed for a nearby target, which starts a swept fit's bounded
   * search and never changes its answer.
   */
  incumbents?: Readonly<
    Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed | null>>
  >;

  /**
   * The paired arms' assessment (`HumanLimbPair.prepareFitted`); its default when
   * absent.
   */
  assess?: HumanLimbPairAssessment;
}
