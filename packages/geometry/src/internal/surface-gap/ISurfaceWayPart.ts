/** What a walk over the triangles beside a way asks. A reader may narrow it while the walk goes on. */
export interface ISurfaceWayPart {
  /** First share of the way. */
  first: number;
  /** Last share of the way. */
  last: number;
  /** Metres from that part of the straight way within which a feature counts. */
  reach: number;
}
