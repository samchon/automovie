import type { IAutoMovieSurfacePlace } from "./IAutoMovieSurfacePlace";

/** A frame that a rig declares, on any body of the staging. */
export interface IAutoMovieFrameBody {
  /** The variant. */
  readonly type: "body";

  /** Body of the staging. */
  readonly body: string;

  /**
   * A site or a link of the body's rig, whose ids share one namespace. Absent,
   * it is the root link. When a model contact has the name of a link, the
   * link keeps its name and the contact's site is named `<name>#contact`.
   */
  readonly frame?: string;

  /**
   * A place on the surface of the named site. The frame then stands at that
   * place with `+Y` along the surface normal. Absent, it is the site's own
   * frame. A link has no surface, so a place on one is not read, with a finding.
   */
  readonly at?: IAutoMovieSurfacePlace;
}
