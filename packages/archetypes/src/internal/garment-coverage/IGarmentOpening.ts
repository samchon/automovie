/** Shell boundary edge that enters a required region. */
export interface IGarmentOpening {
  /** Index of the shell in the measured list. */
  shell: number;

  /** Shell vertex starting the edge in its triangle's winding. */
  from: number;

  /** Shell vertex ending the edge. */
  to: number;

  /** Deepest inset of the edge inside the region in metres. */
  inset: number;

  /** The edge runs along an open skin boundary, so the body surface ends there too. */
  border: boolean;
}
