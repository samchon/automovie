import type { Taken } from "../Taken";

/**
 * Whether a bearer's hand locks with a wrist, its own or the other bearer's.
 */
export function locks(taken: Taken | null): boolean {
  return taken !== null && typeof taken !== "string" && taken.at !== undefined;
}
