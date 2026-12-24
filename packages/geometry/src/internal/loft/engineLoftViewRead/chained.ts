import type { IAutoMovieLoftViewSource } from "../../../geometry/loft/IAutoMovieLoftViewSource";


/**
 * Tell whether a source's sections are conic chains.
 *
 * A chain closes a pole self-similarly: its coordinates fall to zero while
 * tangent angles and shoulders keep their values. The pole's curvature is the
 * section's own shape, not an ellipse's.
 */
export function chained(source: IAutoMovieLoftViewSource.ISource): boolean {
  return (
    source.fullness.kind === "top" &&
    (source.fullness.touch !== null ||
      source.fullness.splits !== null ||
      source.fullness.pieces !== null)
  );
}
