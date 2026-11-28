import type {
  IAutoMovieMotionAudit,
  IAutoMovieMotionGeometry,
} from "@automovie/interface";

/*
 * Resolve the already admitted exclusive description; a physical profile
 * structurally supplies the same collision and joint facts. The body types keep
 * `profile` and `geometry` exclusive, so the supplied member selects the
 * description whether or not the body is tagged.
 */
export function motionAuditGeometry(
  body: IAutoMovieMotionAudit.IBody,
): IAutoMovieMotionGeometry {
  return body.profile !== undefined ? body.profile : body.geometry;
}
