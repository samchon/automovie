import { WINDOW_MM } from "./WINDOW_MM";
import { SUPRASTERNALE } from "./SUPRASTERNALE";

/**
 * Where the neck's level ramp turns from level on f1, mm: a window over
 * suprasternale, so a neck's change moves nothing below suprasternale. The
 * arm's root loop reaches 621.9 mm on the trunk, and its level solve refuses
 * any change of the wall under it
 * (`docs/techniques/centres-and-paths.md`).
 */
export const NECK_START: number = SUPRASTERNALE + WINDOW_MM;
