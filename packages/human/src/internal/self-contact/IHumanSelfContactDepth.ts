import type { IHumanSelfContactPocket } from "./IHumanSelfContactPocket";

/** Penetration evidence for an ordered pair of regions. */
export interface IHumanSelfContactDepth {
  /**
   * The greater penetration in metres, or the local depth of a self fold.
   * Null where the regions cross and neither has a vertex found inside the
   * other, so how deep they go is not known. Without a crossing it is 0.
   */
  readonly depth: number | null;

  /**
   * Each region's deepest vertex inside the other, in region order.
   * A missing pocket has no vertex. A fold within one region has no
   * separate sides, so the entire tuple is null.
   */
  readonly pockets: readonly [
    IHumanSelfContactPocket | null,
    IHumanSelfContactPocket | null,
  ] | null;
}
