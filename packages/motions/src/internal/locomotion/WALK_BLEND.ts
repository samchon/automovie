import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";

/**
 * Seconds over which a cut into a walk inertializes the outgoing pose (a
 * deliberate change of the whole body's action,
 * `AutoMovieMotionHumanCut.blend`).
 */
export const WALK_BLEND: number = AutoMovieMotionHumanCut.blend("deliberate");
