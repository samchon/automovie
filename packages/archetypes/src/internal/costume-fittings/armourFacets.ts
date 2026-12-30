import type { IAutoMovieModelDeclaration, IAutoMovieModelShapeTube } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { sum } from "../authored-measures/sum";
import type { IArmourShell } from "./IArmourShell";

type Dimension = IArmourShell.Dimension;

/**
 * Flat faces over a part of the circle, at least one.
 *
 * The shells of one piece take the same turn for each face, so that those that
 * cover different parts of the circle meet in one surface.
 *
 * @param facet Turn of one flat face, degrees.
 * @param arc The part of the circle; all of it when `null`.
 */
export function armourFacets(
  facet: number,
  arc: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeTube.IArc, Dimension> | null,
): IAutoMovieModelDeclaration.IExpression<Dimension> {
  const turn = arc === null ? 360 : difference<Dimension>(arc.to, arc.from);
  return {
    operator: "max",
    left: 1,
    right: { function: "floor", of: sum<Dimension>(0.5, quotient<Dimension>(turn, facet)) },
  };
}
