import type { IAutoMoviePolarSector, IAutoMovieSource, IAutoMovieViewConic, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";
import { AutoMovieEngineConicPreparation } from "../../../geometry/AutoMovieEngineConicPreparation";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

/** Prepare shared guides and the native quadrature partition. */
export function prepare(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieViewSection.ISection["shoulders"],
): IAutoMovieSource {
  const e: IAutoMovieViewSection.ISection["shoulders"] = box.extents;
  const kappa: IAutoMovieViewSection.ISection["shoulders"] =
    AutoMovieEngineConicPreparation.curvatures(
      AutoMovieEngineConicFieldJet.NUMBER,
      box.extents,
      shoulders,
    );
  const guides: IAutoMovieViewSection.ISection["guides"] = [0, 1, 2, 3].map(
    (g: number): IAutoMoviePolarSector.IGuide => ({
      angle: g * (Math.PI / 2),
      value: e[g]!,
      slope: 0,
      curvature: e[g]! - kappa[g]! * e[g]! * e[g]!,
    }),
  ) as IAutoMovieViewSection.ISection["guides"];
  const conics: IAutoMovieViewConic.ICurve = AutoMovieEngineViewConic.create(
    e,
    shoulders,
    kappa,
  );
  return { box, shoulders: [...shoulders], guides, conics, girth: 0 };
}
