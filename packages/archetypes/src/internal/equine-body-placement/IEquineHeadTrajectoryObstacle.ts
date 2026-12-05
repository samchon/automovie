import type { IEquineHeadTrajectoryBarObstacle } from "./IEquineHeadTrajectoryBarObstacle";
import type { IEquineHeadTrajectorySolidObstacle } from "./IEquineHeadTrajectorySolidObstacle";

/*
 * The head channel's trajectory from one carriage of the neck and head to another,
 * planned around another body.
 *
 * The neck is the bar from its root to the poll and the head the bar from the
 * poll to the muzzle's end, each a capsule of its drawn radius. A trajectory runs
 * straight from the start turns to the goal turns, each bar's turn slerped by
 * the share, when that path keeps both bars clear of every bar of the other
 * body, and of its barrel's own solid, at `CHECKS` shares; otherwise it passes through the first of the
 * authored dips (`DIPS`, the carriage `EquineHeadReach.pitched` gives) whose
 * two legs, start to dip over the first half and dip to goal over the second,
 * keep them clear. No trajectory clears, and it refuses. It is the head's
 * counterpart of planning an arm's trajectory around obstacles: closed-form legs,
 * chosen from a short authored list by an exact segment-distance test.
 */
/**
 * A part of the other body in this animal's model space: a round bar as a
 * capsule's segment and radius, or the barrel as its own solid.
 */
export type IEquineHeadTrajectoryObstacle = IEquineHeadTrajectoryBarObstacle | IEquineHeadTrajectorySolidObstacle;
