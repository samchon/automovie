import type { IHingedStart } from "./IHingedStart";

/**
 * A start at a swivel, nothing vanished.
 */
export function startAt(swivel: number): IHingedStart {
  return { swivel, vanished: false, unreached: false };
}
