import type { Axial } from "./Axial";
import type { Goal } from "./Goal";

/**
 * The axial goals a caller builds up before handing them on.
 */
export type MutableGoals = { -readonly [K in Axial]?: Goal };
