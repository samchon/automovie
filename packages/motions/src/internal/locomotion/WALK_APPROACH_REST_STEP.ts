/**
 * Seconds between two reads of a tracked person's placed root: one walking
 * step, 0.50 to 0.56 s at the 1.8 to 2.0 steps a second of 800 pedestrians
 * (Pachi and Ji 2005, Struct Eng 83(3):36), so a stop is found within the
 * step it is made on.
 */
export const WALK_APPROACH_REST_STEP: number = 0.5;
