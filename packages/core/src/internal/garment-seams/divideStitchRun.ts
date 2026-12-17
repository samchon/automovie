/**
 * Fractions strictly between two stations of a run that bring its vertices
 * within a spacing, at equal steps.
 *
 * GarmentCode d449629979, `pygarment/meshgen/boxmeshgen.py`, `Edge.init_curve`
 * and `BoxMesh.read_stitches`: an edge takes `ceil(length / resolution)` equal
 * steps, and both edges of a seam the count of the longer one.
 *
 * @param from First fraction.
 * @param to Last fraction.
 * @param length Length of the whole run, the longer one of a seam's two.
 */
export function divideStitchRun(
  from: number,
  to: number,
  length: number,
  spacing: number,
): number[] {
  const steps: number = Math.ceil((to - from) * length / spacing);
  return Array.from(
    { length: Math.max(0, steps - 1) },
    (_, i) => from + (to - from) * (i + 1) / steps,
  );
}
