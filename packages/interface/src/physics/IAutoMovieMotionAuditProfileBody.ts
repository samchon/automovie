import type { IAutoMovieMotionAudit } from "./IAutoMovieMotionAudit";
import type { IAutoMoviePhysicalProfile } from "./IAutoMoviePhysicalProfile";

/** An audited body described by its physical profile. */
export interface IAutoMovieMotionAuditProfileBody
  extends IAutoMovieMotionAudit.IPolicy {
  /** Discriminator of a profile body; optional for earlier records. */
  type?: "profile";

  /**
   * Physical profile supplying collision shapes, materials and joint limits;
   * excluded when geometry is supplied.
   */
  profile: IAutoMoviePhysicalProfile;

  /** A profile body excludes a geometry-only description. */
  geometry?: never;
}
