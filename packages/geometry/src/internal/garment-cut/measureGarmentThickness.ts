import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

/**
 * Read the full thickness in metres at the centroid of every flat triangle.
 *
 * A linear ply field takes its mean at the centroid. Measurements stay in
 * draw order even where two pieces share a sewn particle. A cut without
 * material overrides and without folds needs no table.
 *
 * @reference Ericson, Real-Time Collision Detection (2005), section 3.4.
 *   Barycentric interpolation of IAutoMovieGarmentTopology.plies at the centroid.
 */
export function measureGarmentThickness(
  { panels, indices, plies }: Pick<IAutoMovieGarmentTopology, "panels" | "indices" | "plies">,
  pattern: IAutoMovieGarmentPattern,
  base: number,
): IAutoMovieGarmentSolver.IThickness & { readonly maximum: number; readonly stacks?: Float64Array } {
  if (!indices.length) return { base, maximum: base };
  const overrides: Map<string, number> = new Map();
  for (const { id, fabric } of pattern.panels)
    if (fabric && fabric.thickness !== base)
      overrides.set(id, fabric.thickness);
  if (plies === undefined && !overrides.size) return { base, maximum: base };
  let maximum: number = 0;
  const stacks: Float64Array | undefined = plies
    ? new Float64Array(indices.length / 3)
    : undefined;
  let faces: Float64Array | undefined;
  for (let i: number = 0; i < indices.length; i += 3) {
    const row: number = indices[i]!;
    let stack: number = 1;
    if (plies) {
      const a = plies[row]!;
      const b = plies[indices[i + 1]!]!;
      const c = plies[indices[i + 2]!]!;
      const sum: number = a + b + c;
      // A sum of three ply counts may overflow even where their mean fits.
      stack = sum === Infinity ? ((a / 4 + b / 4 + c / 4) / 3) * 4 : sum / 3;
    }
    if (stacks) stacks[i / 3] = stack;
    const thickness: number = overrides.size ? overrides.get(panels[row]!) ?? base : base;
    const full: number = thickness * stack;
    maximum = Math.max(maximum, full);
    if (full === base) continue;
    faces ??= new Float64Array(indices.length / 3).fill(base);
    faces[i / 3] = full;
  }
  return { base, maximum, ...(faces && { faces }), ...(stacks && { stacks }) };
}
