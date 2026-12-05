import type { IAutoMovieVector3 } from "@automovie/interface";
import { prepareMotionHumanAuditDepths } from "../prepareMotionHumanAuditDepths";

import { prepareCentre as autoMovieMotionHumanAuditTangleModelPrepareCentre } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareCentre";

/**
 * A part the arm's reading places.
 */
export interface IArmPart {
  /**
   * Its probes, in its frame.
   */
  probes: readonly IAutoMovieVector3[];

  /**
   * Its bounding sphere's centre as placed.
   */
  centre: ReturnType<typeof autoMovieMotionHumanAuditTangleModelPrepareCentre>;

  /**
   * Its depths as placed.
   */
  depths: ReturnType<typeof prepareMotionHumanAuditDepths>;
}
