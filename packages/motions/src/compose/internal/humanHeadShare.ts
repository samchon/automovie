import type { IAutoMovieMotionHumanJoints } from "@automovie/interface";

/*
 * Head phrases: the head moved on the neck by joint angles, with no target to
 * look at (a nod, a shake, a tilt to one side).
 *
 * Each angle is shared half by the neck and half by the head, the two joints of
 * the cervical chain the rig has. A head aimed at something is the gaze
 * primitive's.
 */

/*
 * The neck's share of a head angle; the head joint takes the rest.
 */
const HUMAN_HEAD_NECK: number = 0.5;

/*
 * A head angle shared between the neck and the head.
 * Parameter axis: Which of the clinical `[flexion, abduction, twist]`.
 * Parameter degrees: The whole angle, degrees.
 * Returns: The two joints' angles.
 */
export function humanHeadShare(
  axis: 0 | 1 | 2,
  degrees: number,
): IAutoMovieMotionHumanJoints.Angles {
  const neck: [number, number, number] = [0, 0, 0];
  neck[axis] = HUMAN_HEAD_NECK * degrees;
  const head: [number, number, number] = [0, 0, 0];
  head[axis] = (1 - HUMAN_HEAD_NECK) * degrees;
  return { neck, head };
}
