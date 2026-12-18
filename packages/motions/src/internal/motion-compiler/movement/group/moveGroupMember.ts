import type {
  IAutoMovieMotionMoved,
  IAutoMovieMotionPose,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";

/**
 * One member of a group movement as a body: its root on the film clock, with
 * no joints of its own and the group's cues.
 *
 * @param root The member's prepared root.
 * @returns The body the movement shows.
 */
export function moveGroupMember(root: IMovementRoot): IAutoMovieMotionMoved.IBody {
  return {
    start: root.span?.start ?? -Infinity,
    end: root.span?.end ?? Infinity,
    instants: [...root.instants],
    cycles: [],
    root: root.at,
    pose: (t: number): IAutoMovieMotionPose => ({
      root: root.at(t),
      links: {},
      travels: {},
    }),
    rate: root.rate,
  };
}
