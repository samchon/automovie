import { constraint } from "./constraint";
import { range } from "./range";

/*
 * The thumb's interphalangeal joint: flexion 90 and hyperextension 5 (the same
 * table's 85-90 and 0-5).
 */
export const THUMB_END = constraint(range(-5, 90), null, null);
