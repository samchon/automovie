import type { IArmPart } from "./IArmPart";
import { prepareBeyond as autoMovieMotionHumanAuditTangleModelPrepareBeyond } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareBeyond";

/**
 * A segment of the arm and one of the rest of the body it is read against.
 */
export interface IArmPair {
  /**
   * The arm's segment.
   */
  i: number;

  /**
   * The body's segment.
   */
  j: number;

  /**
   * The distance of their centres at which their bounding spheres meet.
   */
  reach: number;

  /**
   * The arm's part.
   */
  mine: IArmPart;

  /**
   * The body's part.
   */
  theirs: IArmPart;

  /**
   * The arm's probes in the body's segment.
   */
  over: ReturnType<typeof autoMovieMotionHumanAuditTangleModelPrepareBeyond>;

  /**
   * The body's probes in the arm's segment.
   */
  under: ReturnType<typeof autoMovieMotionHumanAuditTangleModelPrepareBeyond>;
}
