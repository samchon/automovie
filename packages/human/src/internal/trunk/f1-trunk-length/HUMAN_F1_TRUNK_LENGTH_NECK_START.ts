import { HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE } from "./HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE";
import { HUMAN_F1_TRUNK_LENGTH_WINDOW_MM } from "./HUMAN_F1_TRUNK_LENGTH_WINDOW_MM";

/**
 * Where the neck's level ramp turns from level on f1, mm: a window over
 * suprasternale, so a neck's change moves nothing below suprasternale. The
 * arm's root loop reaches 621.9 mm on the trunk, and its level solve refuses
 * any change of the wall under it
 * (`docs/techniques/centres-and-paths.md`).
 */
export const HUMAN_F1_TRUNK_LENGTH_NECK_START: number = HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE + HUMAN_F1_TRUNK_LENGTH_WINDOW_MM;
