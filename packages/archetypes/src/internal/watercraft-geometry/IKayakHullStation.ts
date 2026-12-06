/**
 * One cross-section station along a kayak's hull.
 */
export interface IKayakHullStation {
  /** The station's position along the hull, metres, the bow `+Z`. */
  z: number;

  /** The hull's half-width there. */
  halfWidth: number;

  /** The keel's height there. */
  bottom: number;

  /** The cockpit opening's half-width there, zero where the deck is closed. */
  opening: number;
}
