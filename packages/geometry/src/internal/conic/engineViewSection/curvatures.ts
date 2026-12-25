import type { IAutoMovieQuarters } from "../../../geometry/construction/IAutoMovieQuarters";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures as preparationCurvatures } from "../engineConicPreparation/curvatures";

/** Shared positive guide curvatures, in inverse millimetres. */
export function curvatures(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieQuarters<number>,
): IAutoMovieQuarters<number> {
  return preparationCurvatures(NUMBER, box.extents, shoulders);
}
