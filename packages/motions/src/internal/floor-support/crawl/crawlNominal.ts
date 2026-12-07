import type {
  IAutoMovieMotionHumanCrawl,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedCrawlNominal } from "./IPreparedCrawlNominal";

/**
 * Each limb's nominal place relative to the hips' travel, floor frame: each
 * palm under its shoulder and each knee under its hip joint at the knee's
 * height.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `nominal`.
 */
export function crawlNominal(
  prepared: IPreparedCrawlNominal,
): Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3> {
  const { under, local, knee }: IPreparedCrawlNominal = prepared;
  return {
    leftHand: under("left"),
    rightHand: under("right"),
    leftKnee: { ...local("leftUpperLeg"), y: knee },
    rightKnee: { ...local("rightUpperLeg"), y: knee },
  };
}
