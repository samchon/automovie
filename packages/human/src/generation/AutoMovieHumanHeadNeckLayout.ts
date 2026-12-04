import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadNeckLayout,
} from "@automovie/interface";

import * as implementation from "../internal/head/humanHeadNeckLayout";

/** Original neck placement and its two measured paths, before any cranial caliper, head mass or guide preparation. */
export namespace AutoMovieHumanHeadNeckLayout {
  /**
   * Share the identical original arguments between a neck-only and full-head consumer.
   *
   * The existing placement and NeckCurves owner retain every public target,
   * root/quadrature decision, source parameter and failure. This does not
   * prepare a substitute head or postpone work needed by either neck path.
   * A new immutable input owns a fresh preparation; no cross-input cache exists.
   * Bottom, spacing and optional tragion use the input layout's calibration mm;
   * omitted bottom retains y0 and omitted tragion retains the input placement.
   */
  export function create(
    input: IAutoMovieHumanHeadLayout,
    bottom: number | undefined,
    spacing: number,
    tragion?: number,
  ): IAutoMovieHumanHeadNeckLayout.IOutput {
    return implementation.create(input, bottom, spacing, tragion);
  }

  /** Resolve placement and the normal original without requesting the separate base constraint. */
  export function define(
    input: IAutoMovieHumanHeadLayout,
    bottom: number | undefined,
    spacing: number,
    tragion?: number,
  ): IAutoMovieHumanHeadNeckLayout.IOutput {
    return implementation.define(input, bottom, spacing, tragion);
  }

  /** Explicitly close the lower family; a refusal leaves the caller's independent definition intact. */
  export function close(
    prepared: IAutoMovieHumanHeadNeckLayout.IOutput,
  ): IAutoMovieHumanHeadNeckLayout.IOutput {
    return implementation.close(prepared);
  }
}
