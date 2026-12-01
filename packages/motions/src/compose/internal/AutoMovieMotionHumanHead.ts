import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { AutoMovieMotionHumanJoints } from "./AutoMovieMotionHumanJoints";

/*
 * Head phrases: the head moved on the neck by joint angles, with no target to
 * look at (a nod, a shake, a tilt to one side).
 *
 * Each angle is shared half by the neck and half by the head, the two joints of
 * the cervical chain the rig has. A head aimed at something is the gaze
 * primitive's.
 */
export namespace AutoMovieMotionHumanHead {
  /*
   * The neck's share of a head angle; the head joint takes the rest.
   */
  export const NECK: number = 0.5;

  /*
   * A head angle shared between the neck and the head.
   * Parameter axis: Which of the clinical `[flexion, abduction, twist]`.
   * Parameter degrees: The whole angle, degrees.
   * Returns: The two joints' angles.
   */
  export function share(
    axis: ShareAxis,
    degrees: number,
  ): IAutoMovieMotionHumanJoints.Angles {
    const neck: [number, number, number] = [0, 0, 0];
    neck[axis] = NECK * degrees;
    const head: [number, number, number] = [0, 0, 0];
    head[axis] = (1 - NECK) * degrees;
    return { neck, head };
  }

  /*
   * A tilt: the head leans to one side and comes back.
   * Parameter clock: The action's clock.
   * Parameter rise: The instants the tilt starts growing and is full at.
   * Parameter fall: The instants the tilt starts shrinking and is gone at.
   * Parameter degrees: The lateral flexion at its fullest, degrees.
   * Returns: The primitive, on the head.
   */
  export function tilt(
    clock: IAutoMovieMotionClock,
    rise: readonly [string, string],
    fall: readonly [string, string],
    degrees: number,
  ): IAutoMovieMotionHumanPrimitive {
    return AutoMovieMotionHumanJoints.pulse(
      clock,
      rise,
      fall,
      share(1, degrees),
    );
  }
}

/*
 * The alternatives of `ShareAxis`'s site.
 */
type ShareAxis = 0 | 1 | 2;
