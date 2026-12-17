import type { IAutoMovieResolvedBones } from "@automovie/interface";

import type { IHumanFitPairsCapsule } from "../../collider-distance/IHumanFitPairsCapsule";
import type { IHumanFitPairsGap } from "./IHumanFitPairsGap";

/**
 * Two capsules kept apart.
 */
export interface IHumanFitPairsPair {
  /**
   * The first capsule.
   */
  a: IHumanFitPairsCapsule;

  /**
   * The second capsule.
   */
  b: IHumanFitPairsCapsule;
  /** Tighten the capsule gap with the body's own reference-depth probes. */
  probe?: (
    bones: IAutoMovieResolvedBones,
    gap: IHumanFitPairsGap,
  ) => IHumanFitPairsGap;
}
