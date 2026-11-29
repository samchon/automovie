/*
 * The trunk phrases' former owner: the crouch, the turn pulse, the planted
 * legs and the counterbalance now live in the trunk's one solver
 * (`HumanTrunkPose`), behind the public `AutoMovieMotionHumanTrunk` in
 * `authoring/`. This name re-exports that solver until its readers move to the
 * public owner, and is then deleted.
 */
export { HumanTrunkPose as AutoMovieMotionHumanTrunk } from "./HumanTrunkPose";
