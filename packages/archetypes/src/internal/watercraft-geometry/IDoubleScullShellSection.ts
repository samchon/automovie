/**
 * One cross-section of a racing shell's hull.
 */
export interface IDoubleScullShellSection {
  /** The section's station along the hull, metres, the bow `+Z`. */
  z: number;

  /** The hull's width there. */
  width: number;

  /** The keel's height there. */
  bottom: number;
}
