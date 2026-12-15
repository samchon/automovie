import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanMassSource,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanMassSourceRebase } from "../../../internal/body-anatomy/mass-source/humanMassSourceRebase";
import { humanMassSourceSeed } from "../../../internal/body-anatomy/mass-source/humanMassSourceSeed";

/**
 * Preserve an actual supported mass source, or prepend only an inward extension
 * while retaining all its old scalar functions and both jets.
 */
export namespace AutoMovieHumanMassSource {
  /**
   * Locate the lower guide's actual exit from the same composite parent.
   */
  export function seed(
    part: IAutoMovieViewPart,
    connection: IAutoMovieHumanMassSource.IConnection,
  ): IAutoMovieResult<IAutoMovieHumanMassSource.ISeed, IAutoMovieGeometryError, null> {
    return humanMassSourceSeed(part, connection);
  }

  /**
   * Keep an original root supported by the same actual parent. Otherwise
   * translate every old knot, including the old start, and prepend only an
   * inward extension. No old inner span is stretched. Values, whole old
   * polynomials, both jets and world placement survive that translation. The
   * added prefix and numerical root support do not certify a final join.
   */
  export function rebase(
    definition: IAutoMovieHumanSourceDefinition,
    connection: IAutoMovieHumanMassSource.IConnection,
  ): IAutoMovieResult<IAutoMovieHumanSourceDefinition, IAutoMovieGeometryError, null> {
    return humanMassSourceRebase(definition, connection);
  }
}
