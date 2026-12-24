import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * A carried body's change of posture from the one it rests on its seat in.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanSeatOffset {
  /** The pelvis's tilt about the seat, degrees, positive forward. */
  readonly pitch?: number;

  /** The pelvis's tilt about the seat, degrees, positive to the right. */
  readonly roll?: number;

  /** How far the seat bones rise off the seat, in thigh lengths along the carrier's up. */
  readonly lift?: number;

  /** Flexion added at trunk joints, degrees. */
  readonly flexion?: Readonly<Partial<Record<AutoMovieHumanoidBone, number>>>;

  /**
   * The share of each joint's own twist range it turns by, positive to the left.
   */
  readonly twist?: Readonly<Partial<Record<AutoMovieHumanoidBone, number>>>;

  /**
   * The side the roll and the twist are made to: as stated for the left, and
   * mirrored across the body's midline for the right; the left when absent.
   */
  readonly side?: AutoMovieHumanSide;

  /**
   * The share of the pelvis's tilt each trunk joint takes back, so that the head
   * stays quieter than the seat.
   */
  readonly counter?: Readonly<
    Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanSeatOffset.ICounter>
    >
  >;
}

/** The shares of {@link IAutoMovieMotionHumanSeatOffset}. */
export namespace IAutoMovieMotionHumanSeatOffset {
  /** How much of the pelvis's tilt a joint takes back. */
  export interface ICounter {
    /** The share of the pitch, 0 to 1. */
    readonly pitch: number;

    /** The share of the roll, 0 to 1. */
    readonly roll: number;
  }
}
