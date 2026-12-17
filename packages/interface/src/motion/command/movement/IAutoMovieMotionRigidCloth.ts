import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";
import type { IAutoMovieSoftBodyResolvedAnchor } from "../../../soft/IAutoMovieSoftBodyResolvedAnchor";

/** A pinned cloth the loose bodies run into. */
export interface IAutoMovieMotionRigidCloth {
  /** Frictionless indexed cloth without named states, anchors or colliders. */
  readonly domain: IAutoMovieIndexedSoftCloth;

  /** The film second of the initial state. */
  readonly start: number;

  /** World pin targets at consecutive fixed steps from zero. */
  readonly pins: readonly (readonly IAutoMovieSoftBodyResolvedAnchor[])[];
}
