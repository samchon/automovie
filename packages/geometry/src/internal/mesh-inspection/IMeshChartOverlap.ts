/** One face claimed by two distinct charts in a mesh chart partition check. */
export interface IMeshChartOverlap {
  readonly faceIndex: number;
  readonly existingChart: string;
  readonly collidingChart: string;
}
