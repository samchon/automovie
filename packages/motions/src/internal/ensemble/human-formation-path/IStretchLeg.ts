import type { IStretch } from "./IStretch";

/**
 * A stretch before the half lengths of its corners are known.
 */
export type IStretchLeg = Omit<IStretch, "halfNext" | "halfBefore">;
