import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * Where on a segment a region's ray starts by the body's own measure: the
 * point of the segment from a bone's joint toward a child joint that stands,
 * at rest, at a share of the body's stature above the floor. A landmark that
 * anthropometry measures as a height (the tenth rib's) lies between two
 * joints at a share of the segment that differs from body to body, so it is
 * placed by its height and not by a share of the bone.
 *
 * @todo Waits for the engine to read named frames that a rig declares. Then
 *   those frames replace the fixed places of a body here.
 */
export interface IAutoMovieHumanoidSurfaceRegionsLevel {
  /** Discriminator of a stature level. */
  type: "level";

  /** A level is placed by its height and carries no share. */
  share?: never;

  /** The bone. */
  bone: AutoMovieHumanoidBone;

  /** The child joint the segment runs toward. */
  toward: AutoMovieHumanoidBone;

  /** Height above the floor at rest, as a share of the body's stature. */
  level: number;
}
