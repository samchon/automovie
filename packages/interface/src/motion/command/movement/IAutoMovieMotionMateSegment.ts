import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";

/**
 * A piece worn on the body part it covers, such as a helmet, a cuirass or a
 * greave. It is seated at rest and rides the bone from there.
 *
 * The piece's origin is the centre of what it covers, +Z to the body's front and
 * +Y up the part:
 *
 * - A forearm or lower leg: midway between the bone's joint and the next one, +Y
 *   toward the upper joint.
 * - A hand: half the hand's length from the wrist toward the middle finger's
 *   base, +Y toward the wrist.
 * - The head: midway between the head's joint and the top of the head.
 * - The chest: over the chest's joint, the piece's top at shoulder height.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionMateSegment {
  /** A seat on a body part. */
  readonly type: "segment";

  /** The wearer. */
  readonly wearer: string;

  /** The bone the piece rides. */
  readonly bone: AutoMovieHumanoidBone;

  /**
   * The piece's height along its +Y, metres. A chest piece needs it, since it
   * hangs from the shoulders.
   *
   * @exclusiveMinimum 0
   */
  readonly height?: number;

  /**
   * Parts of the piece that ride another bone from their place in the seated
   * piece, such as a gauntlet's fingers; the whole piece rides `bone` when
   * absent.
   */
  readonly parts?: Readonly<Record<string, AutoMovieHumanoidBone>>;
}
