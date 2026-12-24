import type { IAutoMovieMotionHumanIdleMovement } from "./IAutoMovieMotionHumanIdleMovement";
import type { IAutoMovieMotionHumanIdleSway } from "./IAutoMovieMotionHumanIdleSway";

/**
 * The movement of a person who stays where they are: sway, changes of weight
 * and small unrest of the head and the fingers.
 *
 * Every movement is drawn from the performer's seed, and a performer without
 * one is refused. The feet, the seat and every hold stay where they are, and
 * the body over them follows. It gives way wherever an action moves the same
 * part. A mood such as waiting or nervous is a choice of these values.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLayerIdle {
  /** The variant's tag. */
  readonly type: "idle";

  /** The slow drift of the pelvis over its support. Absent: none. */
  readonly sway?: IAutoMovieMotionHumanIdleSway;

  /**
   * Changes of weight from foot to foot: the amplitude is the share of the
   * weight, between 0 and 0.5, by which the loaded foot carries more than its
   * half. The pelvis drops on the unloaded side, that knee bends and the back
   * stays upright. Only a person standing on both feet makes them. Absent: none.
   */
  readonly weightShift?: IAutoMovieMotionHumanIdleMovement;

  /** Small turns of the head and neck, in degrees. Absent: none. */
  readonly headDrift?: IAutoMovieMotionHumanIdleMovement;

  /**
   * Small bends of the fingers of a hand that holds nothing, in degrees.
   * Absent: none.
   */
  readonly fingers?: IAutoMovieMotionHumanIdleMovement;

  /**
   * How far the gaze may wander, in degrees from straight ahead, while no action
   * leads it. Absent: it does not wander.
   *
   * @exclusiveMinimum 0
   */
  readonly allowGazeDrift?: number;
}
