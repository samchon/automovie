import { BOWLING_LANE_INCH } from "./BOWLING_LANE_INCH";

export const BOWLING_LANE_REFERENCE = {
  spacing: 12 * BOWLING_LANE_INCH,
  headpin: 720 * BOWLING_LANE_INCH,
  pit: 34.1875 * BOWLING_LANE_INCH,
  approach: 180 * BOWLING_LANE_INCH,
  foulLine: BOWLING_LANE_INCH,
  gutter: 9.25 * BOWLING_LANE_INCH,
  gutterDrop: 0.11,
  slab: 0.12,
  spot: 1.125 * BOWLING_LANE_INCH,
  inlay: 0.0005,
  mass: 1000,
} as const;
