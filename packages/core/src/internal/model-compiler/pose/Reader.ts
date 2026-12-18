import type { Placed } from "./Placed";

/** Places the links at the joint values a caller sets. */
export type Reader = (state: Readonly<Partial<Record<string, number>>>) => Placed;
