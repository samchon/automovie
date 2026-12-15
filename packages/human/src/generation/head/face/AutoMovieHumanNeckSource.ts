import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanNeckPrior,
  IAutoMovieHumanNeckSource,
} from "@automovie/interface";

import { humanNeckSourceOf } from "../../../internal/neck/neck-source/humanNeckSourceOf";
import { humanNeckSourcePoint } from "../../../internal/neck/neck-source/humanNeckSourcePoint";

/**
 * The retained neck's generating records, before any chain is constructed. The
 * head needs their mean, adopted posterior C7 point and endpoint jet; the
 * transitional trunk adapter now evaluates the composed mass instead of
 * constructing another skin from these original harmonic rows. Their private
 * shape and XZ perimeter normalization are not a published infrathyroid plane
 * or a closed three-dimensional base-tape construction. One rigid AP frame map
 * registers that local prior at the shared body-input C7 before its rows, mean,
 * posterior, head or joint consumers are published.
 */
export namespace AutoMovieHumanNeckSource {
  /**
   * Resolve world inputs into their one calibration-space source definition.
   */
  export function of(
    inputs: Pick<IAutoMovieHumanHeadInputs, "neck" | "neckBase" | "sex">,
    scale: number,
    prior?: IAutoMovieHumanNeckPrior.IPrior,
  ): IAutoMovieHumanNeckSource.IOutput {
    return humanNeckSourceOf(inputs, scale, prior);
  }

  /**
   * Evaluate the original harmonic authoring row, before any interpolation.
   */
  export function point(
    row: IAutoMovieHumanNeckSource.IRow,
    phase: number,
  ): AutoMovieVector3Tuple {
    return humanNeckSourcePoint(row, phase);
  }
}
