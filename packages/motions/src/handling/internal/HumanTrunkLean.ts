/*
 * The hip hinge's former owner: `lean`, `hang`, `moving` and the closed-form
 * `least` now live in the trunk's one solver (`HumanTrunkPose`), behind the
 * public `AutoMovieMotionHumanTrunk` in `authoring/`. This name re-exports that
 * solver until its readers move to the public owner, and is then deleted.
 */
export { HumanTrunkPose as HumanTrunkLean } from "../../compose/internal/HumanTrunkPose";
