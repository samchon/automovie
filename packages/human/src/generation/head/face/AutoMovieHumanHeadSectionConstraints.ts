import type { IAutoMovieHumanHeadSectionConstraints } from "@automovie/interface";

import { humanHeadSectionConstraintsFrontal } from "../../../internal/head/head-section-constraints/humanHeadSectionConstraintsFrontal";
import { humanHeadSectionConstraintsLateral } from "../../../internal/head/head-section-constraints/humanHeadSectionConstraintsLateral";

/**
 * Independent named head points constrain the original section that owns them.
 * These local dimension solves use the engine's actual section definition;
 * neither a mesh, a reference residual nor a translated finished part enters.
 */
export namespace AutoMovieHumanHeadSectionConstraints {
  /**
   * Lateral extent that puts a named point at its supplied half breadth. The
   * fixed forward coordinate is relative to the actual section origin.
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
