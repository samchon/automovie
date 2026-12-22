import type { SolidMeshLoopChart } from "./SolidMeshLoopChart";

/** One loop's readings prepared for a face, never published to a body. */
export interface ISolidMeshLoopState {
  /** Copied numerical chart. */
  chart: SolidMeshLoopChart;
  /** Kept-side predicate over that copy. */
  side: (u: number, v: number) => boolean;
  /** Metric segment differences, dx/dy per edge. */
  deltas: Float64Array;
  /** Packed chart vertex coordinates, u/v per vertex. */
  coords: Float64Array;
  /**
   * Chart box: lowest and highest station, then phase middle and half width.
   *
   * The half width is Infinity when the phases span half a period or more.
   */
  box: readonly [number, number, number, number];
}
