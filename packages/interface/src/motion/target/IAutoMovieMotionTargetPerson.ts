import type { IAutoMovieHumanoidSurfaces } from "../../pose/IAutoMovieHumanoidSurfaces";
import type { AutoMovieHumanoidRegion } from "../../skeleton/AutoMovieHumanoidRegion";

/**
 * A region of another subject's body, committed to at the action's commit
 * event and tracked afterwards.
 */
export interface IAutoMovieMotionTargetPerson {
  /** Discriminator. */
  kind: "person";
  /** The other subject's id. */
  subject: string;
  /** The region aimed at. */
  region: AutoMovieHumanoidRegion;
  /**
   * Where on the region, from its point across its tangent plane, laid on the
   * body's curved surface rather than the flat plane: the surface point and its
   * outward normal there (`AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset`).
   * A seeded strike offset (`AutoMovieMotionHumanVariation.strike`) is aimed
   * through it. The region's own point when absent; refused on a region an
   * offset cannot be laid across (the palms, soles, heels, seat and the digits'
   * tips and pads).
   */
  tangent?: IAutoMovieHumanoidSurfaces.ITangent;
}
