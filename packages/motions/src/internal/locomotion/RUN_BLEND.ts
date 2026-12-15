import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";

/**
 * Offset decay time of a cut out of a run into another locomotion or a stand,
 * seconds (a deliberate change of the whole body's action,
 * `AutoMovieMotionHumanCut.blend`).
 */
export const RUN_BLEND: number = AutoMovieMotionHumanCut.blend("deliberate");
