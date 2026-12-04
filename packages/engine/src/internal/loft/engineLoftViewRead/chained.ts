import type { IAutoMovieLoftViewSource } from "@automovie/interface";

/*
 * Whether a source's sections are conic chains (touch offsets, splits or split
 * lists) rather than four plain quarters.
 *
 * Such a source closes a pole self-similarly: its coordinates fall to zero in
 * the pole parameter while every tangent angle and shoulder keeps its own
 * source value, so the cap is the end section shrunk to a point. The surface
 * has a tangent plane there when the coordinates fall together; its curvature
 * at the pole is that of the section's own shape, not an ellipse's.
 */
export function chained(source: IAutoMovieLoftViewSource.ISource): boolean {
  return (
    source.fullness.kind === "top" &&
    (source.fullness.touch !== null ||
      source.fullness.splits !== null ||
      source.fullness.pieces !== null)
  );
}
