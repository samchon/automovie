/**
 * One fixed-footprint differential probe.
 *
 * Writers own only precompiled sampling terms.
 */
export interface IRigSweepProbe {
  points: Array<(out: Float64Array, at: number) => void>;
  span: number;
}
