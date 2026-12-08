import type {
  IAutoMovieSurfaceGraphicLayer,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

/**
 * Check one layer's face-fraction box: a negative corner, a nonpositive size
 * and an edge past the face's right or bottom each raise their own finding.
 */
export function appendBox(
  layer: IAutoMovieSurfaceGraphicLayer.IBox,
  path: string,
  collector: IAutoMovieViolationCollector,
): void {
  for (const axis of [
    "x",
    "y",
  ] satisfies (keyof IAutoMovieSurfaceGraphicLayer.IBox)[])
    collector.range(`${path}.${axis}`, layer[axis], 0, 1, `layer ${axis}`);
  for (const size of [
    "width",
    "height",
  ] satisfies (keyof IAutoMovieSurfaceGraphicLayer.IBox)[])
    collector.positive(`${path}.${size}`, layer[size], `layer ${size}`);
  for (const [corner, size] of [
    ["x", "width"],
    ["y", "height"],
  ] satisfies [
    keyof IAutoMovieSurfaceGraphicLayer.IBox,
    keyof IAutoMovieSurfaceGraphicLayer.IBox,
  ][]) {
    const start: number = layer[corner];
    const extent: number = layer[size];
    if (start + extent > 1)
      collector.push(
        "range",
        `${path}.${size}`,
        `layer ${corner} + ${size} must be at most 1, but was ${start + extent}`,
        extent,
      );
  }
}
