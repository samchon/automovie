import type { IAutoMovieSurfacePlace } from "./IAutoMovieSurfacePlace";

/** A frame that a rig declares, on any body of the staging. */
export interface IAutoMovieFrameBody {
  /** The variant. */
  readonly type: "body";

  /** Body of the staging. */
  readonly body: string;

  /**
   * A public site or public link of the body. Absent, it is the root link.
   *
   * On a hand-written rig, links and sites share one namespace. On a body made
   * of parts, only what the outermost part publishes (its public sites, its
   * root link and the links of its own joints) is reachable here; nested
   * internal paths and synthetic suffixes are never public names.
   */
  readonly frame?: string;

  /**
   * Explicitly addresses a place's ground or surface patch without synthetic
   * suffixes on {@link frame}. Absent addresses the named site or link directly.
   */
  readonly surface?: "ground" | "patch";

  /**
   * A place on the surface of the named site. The frame then stands at that
   * place with `+Y` along the surface normal. Absent, it is the site's own
   * frame. A link has no surface, so a place on one is not read, with a finding.
   */
  readonly at?: IAutoMovieSurfacePlace;
}
