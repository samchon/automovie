import { AutoMovieEngineIllinois } from "@automovie/engine";
import type { IAutoMovieHumanHeadSectionConstraints } from "@automovie/interface";

import { humanHeadSectionConstraintsAccepted } from "./humanHeadSectionConstraintsAccepted";
import { humanHeadSectionConstraintsAdmit } from "./humanHeadSectionConstraintsAdmit";
import { humanHeadSectionConstraintsRadius } from "./humanHeadSectionConstraintsRadius";

/**
 * Anterior-quarter fullness through ft, preserving all four supports. The
 * rational quarter's point supplies a dimensionless initial bracket; the
 * actual engine section, including its shared-curvature construction,
 * determines the result. This does not claim that its raw loft is admitted.
 *
 * @evidence contracts/common.md#principled-implementation Solves the actual section radius at the independent ft ray, retaining posterior shoulder inputs and four cranial supports. The rational weight only initializes the bracket; it does not prove the engine's full representable G2 domain or residual continuity. Failed evaluations remain explicit. Shared guide curvature can change posterior spans, which remain part of the complete observation round.
 * @evidence contracts/common.md#clear-and-simple-design Returns the common anterior shoulder for the symmetric two front quarters.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not narrow the full cranial breadth or credit the retired radial taper as active delivery.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes the rational bracket from the engine-owned curve and separate convexity admission.
 * @evidence contracts/performance.md#efficient-algorithms Checks the analytic candidate against the actual source, then uses bounded bracketing and Illinois with the retained binary refinement rather than whole-head regeneration.
 * @evidence contracts/performance.md#reuse-equivalent-work One solved shoulder supplies both anterior source quarters.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns a scalar; local closures and section records are released with the call.
 */
export function humanHeadSectionConstraintsFrontal(
  extents: IAutoMovieHumanHeadSectionConstraints.Extents,
  posterior: number,
  forward: number,
  half: number,
): number {
  humanHeadSectionConstraintsAdmit(extents, [posterior, posterior, posterior, posterior]);
  const u: number = forward / extents[0];
  const v: number = half / extents[1];
  if (u <= 0 || u >= 1 || v <= 0 || v >= 1 || u + v <= 1)
    throw new Error(
      "Frontal point must lie inside its support box and outside its diagonal chord",
    );
  const weight: number = (u + v - 1) / (2 * Math.sqrt((1 - u) * (1 - v)));
  const angle: number = Math.atan2(half, forward);
  const target: number = Math.hypot(forward, half);
  function residual(w: number): number {
    const shoulder: number = w / (1 + w);
    return (
      humanHeadSectionConstraintsRadius(extents, [shoulder, posterior, posterior, shoulder], angle) -
      target
    );
  }
  if (humanHeadSectionConstraintsAccepted(residual(weight), target)) return weight / (1 + weight);
  let lo: number = weight;
  let hi: number = weight;
  for (let i: number = 0; residual(lo) > 0 && i < 64; i++) lo /= 2;
  for (let i: number = 0; residual(hi) < 0 && i < 64; i++) hi *= 2;
  if (
    lo <= 0 || Math.abs(hi) === Infinity || residual(lo) > 0 || residual(hi) < 0
  )
    throw new Error("Frontal point has no original-quarter bracket");
  const solved: number | null = AutoMovieEngineIllinois.root(
    residual,
    lo,
    hi,
    Number.EPSILON * target,
    64,
  );
  if (
    solved !== null &&
    Math.abs(solved) !== Infinity &&
    humanHeadSectionConstraintsAccepted(residual(solved), target)
  )
    return solved / (1 + solved);
  for (let i: number = 0; i < 60; i++) {
    const middle: number = (lo + hi) / 2;
    if (residual(middle) < 0) lo = middle;
    else hi = middle;
  }
  const result: number = (lo + hi) / 2;
  return result / (1 + result);
}
