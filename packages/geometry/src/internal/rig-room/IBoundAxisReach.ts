/**
 * Closed-form feasible root-shift intervals along one free unit axis for
 * simultaneous two-link reach pins, with inner reach holes removed.
 */
export interface IBoundAxisReach {
  readonly status: "feasible" | "unreachable" | "degenerate_axis";
  /** Disjoint sorted closed feasible shift intervals `[least, most]` along the unit axis. */
  readonly intervals: readonly { readonly least: number; readonly most: number }[];
  /** Nearest legal shift to `preferred` across all feasible intervals, or `null` if none. */
  readonly nearest: number | null;
}
