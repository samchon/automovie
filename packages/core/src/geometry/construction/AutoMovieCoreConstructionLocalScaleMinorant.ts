import type { IAutoMovieConstructionLocalScaleMinorant } from "@automovie/interface";

import { createConstructionLocalScaleMinorant } from "../../internal/solid-construction/createConstructionLocalScaleMinorant";

/**
 * IAutoMovieConstructionLocalScaleMinorant.Certify one uniform attenuation of a
 * positive nonuniform scale field.
 */
export namespace AutoMovieCoreConstructionLocalScaleMinorant {
  /**
   * Apply at most one constant attenuation and certify its literal result.
   *
   * The exact-real maximum multiplier is min(1, min(F_k/v_k)). Only violated
   * caps form a ratio. Its predecessor supplies one guarded Float64 candidate;
   * direct bound, log and delegated geometry checks remain the authority.
   * Positive subnormal values are allowed only if every postcondition holds; a
   * zero from predecessor or multiplication is an explicit refusal.
   *
   * This certifies the discrete columns. The returned factor is f=alpha*v; the
   * caller scales raw first jets by f and raw second jets by f squared.
   * Relative to the last v-field's jets, these changes are alpha and alpha
   * squared, with no phase-dependent derivative terms and the same existing
   * interpolation. It proves no continuous-phase minorant or embedded band and
   * does not repair a backward ribbon.
   *
   * @param lastField Last positive field, with one value per original column.
   * @param forwardCaps Nonempty original admitted forward constraints.
   * @param certifyColumn Original owner's literal scaled-vector and geometry
   *   certificate.
   * @returns A new certified field or a named refusal; never retries or mutates
   *   inputs.
   */
  export function create(
    lastField: readonly number[],
    forwardCaps: readonly IAutoMovieConstructionLocalScaleMinorant.ICap[],
    certifyColumn: IAutoMovieConstructionLocalScaleMinorant.Certify,
  ): IAutoMovieConstructionLocalScaleMinorant.IResult {
    return createConstructionLocalScaleMinorant(
      lastField,
      forwardCaps,
      certifyColumn,
    );
  }
}
