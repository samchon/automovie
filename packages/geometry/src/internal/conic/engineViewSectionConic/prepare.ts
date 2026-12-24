
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { create } from "../engineViewConic/create";
import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import type { IAutoMovieSource } from "../../../geometry/construction/IAutoMovieSource";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";

/** Prepare shared guides and the native quadrature partition. */
export function prepare(
  box: IAutoMovieViewSection.IBox,
  shoulders: IAutoMovieViewSection.ISection["shoulders"],
): IAutoMovieSource {
  const e: IAutoMovieViewSection.ISection["shoulders"] = box.extents;
  const kappa: IAutoMovieViewSection.ISection["shoulders"] =
    curvatures(NUMBER, box.extents, shoulders);
  const guides: IAutoMovieViewSection.ISection["guides"] = [0, 1, 2, 3].map(
    (g: number): IAutoMoviePolarSector.IGuide => ({
      angle: g * (Math.PI / 2),
      value: e[g]!,
      slope: 0,
      curvature: e[g]! - kappa[g]! * e[g]! * e[g]!,
    }),
  ) as IAutoMovieViewSection.ISection["guides"];
  const conics: IAutoMovieViewConic.ICurve = create(e, shoulders, kappa);
  return { box, shoulders: [...shoulders], guides, conics, girth: 0 };
}
