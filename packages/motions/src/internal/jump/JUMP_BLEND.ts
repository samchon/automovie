import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";

/**
 * Offset decay time of a cut out of the settled jump, seconds (a deliberate
 * change of the whole body's action, `AutoMovieMotionHumanCut.blend`).
 */
export const JUMP_BLEND: number = AutoMovieMotionHumanCut.blend("deliberate");
