import type { IAutoMovieOpeningProfile } from "./IAutoMovieOpeningProfile";

/**
 * One opening through a boundary.
 *
 * What fills it is an element, so its leaves are parts of a placed model like any
 * other. They move by the joints of that model, and a name such as open or closed is a
 * pose of these joints.
 */
export interface IAutoMovieBuiltOpening {
  /** Identity, unique among the openings of the layer. */
  id: string;

  /** Non-blank open label such as `door`, `window`, `arch`, or `passage`. */
  kind: string;

  /** The boundary that it pierces. */
  boundary: string;

  /** The element that fills it, or `null` for an open cut. */
  fill: string | null;

  /**
   * The void that it cuts in the face of its boundary. Absent, it lies somewhere in
   * that face.
   */
  profile?: IAutoMovieOpeningProfile;
}
