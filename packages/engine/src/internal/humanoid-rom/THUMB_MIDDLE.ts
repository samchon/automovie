import { range } from "./range";
import { constraint } from "./constraint";

/*
 * The thumb's metacarpophalangeal joint: flexion 0 to 55 (the same goniometry
 * table's 50-55); its small abduction has no located norm, so it stays
 * immobile.
 */
export const THUMB_MIDDLE = constraint(range(0, 55), null, null);
