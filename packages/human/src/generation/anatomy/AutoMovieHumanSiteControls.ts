import type {
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSiteConstraints,
  IAutoMovieHumanSiteControls,
  IAutoMovieLoftViewSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanSiteControlsNative } from "../../internal/calibration/site-controls/humanSiteControlsNative";
import { humanSiteControlsOutline } from "../../internal/calibration/site-controls/humanSiteControlsOutline";
import { humanSiteControlsPrepare } from "../../internal/calibration/site-controls/humanSiteControlsPrepare";

/**
 * Common generating scalar controls and local native field, before either
 * adjoining original is published.
 */
export namespace AutoMovieHumanSiteControls {
  /**
   * Resolve original scalar controls directly from anatomical/site input.
   * Global natural interpolation requires its whole original knot set; that
   * mathematical dependency is kept without constructing a neighbouring part.
   * Native contact readers and actual part publication consume this same
   * call-owned declaration, physical parameter and available source jets.
   */
  export function prepare(
    input: IAutoMovieHumanSectionSource,
    constraints?: IAutoMovieHumanSiteConstraints.IOwner,
    sharedFrame?: IAutoMovieHumanSiteControls.IFrame,
  ): IAutoMovieHumanSiteControls.IOutput {
    return humanSiteControlsPrepare(input, constraints, sharedFrame);
  }

  /**
   * Own one explicit native preparation for an original scalar declaration.
   * Replacing a scalar requires a new supplier; unchanged contact readers share
   * the same admitted physical-parameter coefficients and refusal.
   */
  export function native(
    name: string,
    scalars: IAutoMovieLoftViewSource.IInput,
  ): IAutoMovieHumanSiteControls.IControls["field"] {
    return humanSiteControlsNative(name, scalars);
  }

  /**
   * Copy a signed original scalar, including its authored normalized jets,
   * bounds and zero closing knots.
   */
  export function outline(
    input: Pick<
      IAutoMovieHumanSectionSource,
      "sites" | "pole" | "poleJets" | "ranges" | "parameter"
    >,
    quarter: 0 | 1 | 2 | 3,
  ): IAutoMovieViewPart.IOutline {
    return humanSiteControlsOutline(input, quarter);
  }
}
