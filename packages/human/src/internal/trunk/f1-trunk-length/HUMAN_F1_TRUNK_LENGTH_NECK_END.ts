import { HUMAN_F1_TRUNK_LENGTH_NECK } from "./HUMAN_F1_TRUNK_LENGTH_NECK";
import { HUMAN_F1_TRUNK_LENGTH_WINDOW_MM } from "./HUMAN_F1_TRUNK_LENGTH_WINDOW_MM";

/**
 * Where the neck's level ramp turns level again on f1, mm: a window under the
 * side's top.
 */
export const HUMAN_F1_TRUNK_LENGTH_NECK_END: number = HUMAN_F1_TRUNK_LENGTH_NECK.side - HUMAN_F1_TRUNK_LENGTH_WINDOW_MM;
