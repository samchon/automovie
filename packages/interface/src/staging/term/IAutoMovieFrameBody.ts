import type { IAutoMovieSurfacePlace } from "./IAutoMovieSurfacePlace";

/** A frame that a rig declares, on any body of the staging. */
export interface IAutoMovieFrameBody {
  /** The variant. */
  readonly type: "body";

  /** Body of the staging. */
  readonly body: string;

  /**
   * A public site or public link of the body, or the place named by
   * {@link surface}. Omitting both fields selects the root link.
   *
   * On a hand-written rig, links and sites share one namespace. On a body made
   * of parts, only what the outermost part publishes (its public sites, its
   * root link and the links of its own joints) is reachable here. Resolve
   * the entire published name literally, including any trailing `#contact`.
   * Neither nested internal paths nor generated suffixes publish a frame.
   */
  readonly frame?: string;

  /**
   * Select a place's ground or its flat, hole-free patch. Give the same
   * `spaceId/surfaceId` in {@link frame} for either role. A missing frame or
   * unavailable role gives a finding, even if a site has the same spelling.
   * Omit this field to address the named site or link directly.
   */
  readonly surface?: "ground" | "patch";

  /**
   * A place on the surface of the named site. The frame then stands at that
   * place with `+Y` along the surface normal. Absent, it is the site's own
   * frame. A link has no surface, so a place on one is not read, with a finding.
   */
  readonly at?: IAutoMovieSurfacePlace;
}
