import { constraint } from "./constraint";
import { range } from "./range";

/*
 * A finger's distal interphalangeal joint: a hinge, flexion 90 and
 * hyperextension 20 (the same table's 80-90 and 20; AAOS 90 as relayed).
 */
export const END_JOINT = constraint(range(-20, 90), null, null);
