import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";
import { AutoMovieEngineConicPreparation } from "../../../geometry/AutoMovieEngineConicPreparation";

/** Shared positive guide curvatures, in inverse millimetres. */
export function curvatures(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieQuarters<number>,
): IAutoMovieQuarters<number> {
  return AutoMovieEngineConicPreparation.curvatures(
    AutoMovieEngineConicFieldJet.NUMBER,
    box.extents,
    shoulders,
  );
}
