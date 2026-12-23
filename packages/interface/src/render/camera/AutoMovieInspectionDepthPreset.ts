/**
 * How the `depth` shade normalizes camera-space distance.
 *
 * `linear` clamps `1 - viewZ / range` over the fixed range of a room, 20 m;
 * state an `IAutoMovieDepthRange` for a scene of another size. `relative` stretches inverse depth to the frame's own
 * minimum and maximum, near bright, the normalization the VACE depth
 * annotators (MiDaS DPT-Hybrid, Depth Anything V2) apply before a control
 * adapter reads the map.
 */
export type AutoMovieInspectionDepthPreset =
  /** Fixed metric range, near bright. */
  | "linear"

  /** Per-frame inverse depth, near bright. */
  | "relative";
