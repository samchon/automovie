import type { IGarmentInterval } from "./IGarmentInterval";

/** Anchor and placement findings of one shell, with ascending indices. */
export interface IGarmentShellReport {
  /** Shell name. */
  name: string;

  /** Array lengths, indices or coordinates are unusable, so nothing else was checked. */
  malformed: boolean;

  /** Vertices whose anchor names no skin vertex or skin edge. */
  unbound: number[];

  /** Anchored vertices farther from their anchor point than the maximum standoff. */
  detached: number[];

  /**
   * Anchored vertices within the maximum standoff but below the minimum gap
   * along the skin's outward normal, or where the skin has no outward normal.
   */
  sunken: number[];

  /** Triangles of anchored vertices that no single skin triangle holds. */
  straddling: number[];

  /** Triangles wound against the skin triangle that holds them. */
  reversed: number[];

  /** Observed outward gap over anchored vertices, or null without one. */
  gap: IGarmentInterval | null;

  /** Largest distance of an anchored vertex from its anchor point, or null without one. */
  distance: number | null;
}
