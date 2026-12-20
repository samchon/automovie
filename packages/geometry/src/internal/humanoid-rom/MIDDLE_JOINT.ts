import { constraint } from "./constraint";
import { range } from "./range";

/*
 * A finger's proximal interphalangeal joint: a hinge, flexion 0 to 115 (the
 * same table's 100-115).
 */
export const MIDDLE_JOINT = constraint(range(0, 115), null, null);
