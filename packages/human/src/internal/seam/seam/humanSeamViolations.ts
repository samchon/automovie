import type {
  IAutoMovieHumanSeam,
  IAutoMovieHumanSeamConstruction,
} from "@automovie/interface";

/**
 * What a reading fails of its declared continuity: one line per failed
 * order, empty when the seam holds. G0 judges the gap, G1 the angle as
 * well, G2 the curvature jump as well.
 */
export function humanSeamViolations(
  reading: IAutoMovieHumanSeamConstruction.IMeasure,
  continuity: IAutoMovieHumanSeam.Continuity,
  tolerance: IAutoMovieHumanSeamConstruction.ITolerance,
): string[] {
  const out: string[] = [];
  if (reading.gap > tolerance.gap)
    out.push(`gap ${reading.gap} mm > ${tolerance.gap} mm`);
  if (continuity !== "G0" && reading.angle > tolerance.angle)
    out.push(`angle ${reading.angle} rad > ${tolerance.angle} rad`);
  if (continuity === "G2" && reading.curvature > tolerance.curvature)
    out.push(
      `curvature jump ${reading.curvature} /mm > ${tolerance.curvature} /mm`,
    );
  return out;
}
