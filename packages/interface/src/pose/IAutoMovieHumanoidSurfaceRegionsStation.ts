import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * Where on a segment a region's ray starts: a share of the way from a bone's
 * joint toward a child joint, or the centre of the bone's collider bounds.
 *
 * @todo Waits for the engine to read named frames that a rig declares. Then
 *   those frames replace the fixed places of a body here.
 */
export interface IAutoMovieHumanoidSurfaceRegionsStation {
  /** Discriminator of a bone-share station. */
  type: "station";

  /** A station is placed by its share and carries no level. */
  level?: never;

  /** The bone. */
  bone: AutoMovieHumanoidBone;

  /** A child joint to interpolate toward, or the colliders' bounds centre. */
  toward: AutoMovieHumanoidBone | "centre";

  /** Share of the way toward the child joint. */
  share: number;
}
