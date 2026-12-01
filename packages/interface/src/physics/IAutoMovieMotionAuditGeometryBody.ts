import type { IAutoMovieMotionAudit } from "./IAutoMovieMotionAudit";
import type { IAutoMovieMotionGeometry } from "./IAutoMovieMotionGeometry";

/** An audited body described by geometry alone. */
export interface IAutoMovieMotionAuditGeometryBody
  extends IAutoMovieMotionAudit.IPolicy {
  /** Discriminator of a geometry-only body; optional for earlier records. */
  type?: "geometry";

  /**
   * Geometry-only collision and joint description; excluded when profile is
   * supplied.
   */
  geometry: IAutoMovieMotionGeometry;

  /** A geometry body excludes a physical profile. */
  profile?: never;
}
