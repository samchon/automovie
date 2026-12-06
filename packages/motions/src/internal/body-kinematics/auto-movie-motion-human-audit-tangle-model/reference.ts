import type { IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";

/**
 * Each probe of segment `i`'s reference depth in segment `j`: the depth it
 * may keep there before the audit reads it as a tangle, which a planner keeps
 * its probes within.
 * Parameter m: The body's model.
 * Parameter i: The segment whose probes are read.
 * Parameter j: The segment they are read in.
 * Returns: Metres per probe, the model's own record; `Infinity` for a corner
 * of a pair whose colliders overlap past the skin by their build.
 */
export function reference(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  j: number,
): Float64Array {
  return m.baseline[i * m.parts.length + j]!;
}
