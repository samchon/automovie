import type { IAutoMovieHumanHeadSectionConstraints } from "@automovie/interface";

import { humanHeadSectionConstraintsFrontal } from "../internal/head/head-section-constraints/humanHeadSectionConstraintsFrontal";
import { humanHeadSectionConstraintsLateral } from "../internal/head/head-section-constraints/humanHeadSectionConstraintsLateral";

/**
 * Independent named head points constrain the original section that owns them.
 * These local dimension solves use the engine's actual section definition;
 * neither a mesh, a reference residual nor a translated finished part enters.
 *
 * @evidence contracts/common.md#principled-implementation Closes a supplied point on the actual four-support section, keeping the other independent supports and the point's world frame.
 * @evidence contracts/common.md#clear-and-simple-design Two scalar solves own lateral extent and anterior fullness; the head source owns their height paths.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No alternate Human conic, source fitting, queried-value clamp or anatomical offset is introduced.
 * @evidence contracts/common.md#meaningful-documentation Separates original section constraints from complete skin, extrema and reference acceptance.
 * @evidence contracts/performance.md#efficient-algorithms An analytic conic candidate is checked on the actual native value; unresolved candidates use bounded bracketing and Illinois with the retained sixty-step binary refinement, without generating a head.
 * @evidence contracts/performance.md#reuse-equivalent-work Solved dimensions are shared by all source readings and loft stations of the caller.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Only returned scalars survive; there is no global source cache.
 */
export namespace AutoMovieHumanHeadSectionConstraints {
  /**
   * Lateral extent that puts a named point at its supplied half breadth. The
   * fixed forward coordinate is relative to the actual section origin.
   *
   * @evidence contracts/common.md#principled-implementation Solves the original section radius on the ray through the independent named point, changing only the two equal lateral supports. Bisection requires a continuous residual on its bracket; basic input bounds alone do not certify the engine's representable G2 domain, and every failed evaluation is exposed.
   * @evidence contracts/common.md#clear-and-simple-design Returns one lateral source value before any loft or tree is constructed.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No whole-ring half-width is substituted for the width at another forward datum.
   * @evidence contracts/common.md#meaningful-documentation States local forward coordinate, target half breadth and preserved quarter inputs.
   * @evidence contracts/performance.md#efficient-algorithms Checks the rational conic candidate on the actual G2 source, then uses at most sixty-four bracket expansions and bounded Illinois/binary refinement when required.
   * @evidence contracts/performance.md#reuse-equivalent-work The caller retains the result at its named source station.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Temporary section records are invocation-local.
   */
  export function lateral(
    extents: IAutoMovieHumanHeadSectionConstraints.Extents,
    shoulders: IAutoMovieHumanHeadSectionConstraints.Extents,
    forward: number,
    half: number,
  ): number {
    return humanHeadSectionConstraintsLateral(
      extents,
      shoulders,
      forward,
      half,
    );
  }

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
  export function frontal(
    extents: IAutoMovieHumanHeadSectionConstraints.Extents,
    posterior: number,
    forward: number,
    half: number,
  ): number {
    return humanHeadSectionConstraintsFrontal(
      extents,
      posterior,
      forward,
      half,
    );
  }
}
