/*
 * The trunk lean primitives' former owner: the tilt, the pivots about the hips
 * and the root, the sway, the tip and the bow now live in the trunk's one
 * solver (`HumanTrunkPose`), behind the public `AutoMovieMotionHumanTrunk` in
 * `authoring/`. This name re-exports that solver until its readers move to the
 * public owner, and is then deleted.
 */
export { HumanTrunkPose as AutoMovieMotionHumanLean } from "./HumanTrunkPose";
