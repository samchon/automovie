import type { IAutoMovieGarmentRing, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Ring = IAutoMovieModelDeclaration.IBind<IAutoMovieGarmentRing, string>;

function barrelRing(
  figure: IQuadrupedFigure,
  z: Measure,
): Ring {
  const { across, along, axis, trunk, radius, level, upright } = figure.barrel;
  const diag = AutoMovieArchetypeMeasure.product([Math.SQRT1_2, radius]);
  const dx = AutoMovieArchetypeMeasure.sum([level, diag]);
  const dy = AutoMovieArchetypeMeasure.sum([upright, diag]);
  const neg = (value: Measure): Measure => AutoMovieArchetypeMeasure.product([-1, value]);
  const halfTrunk = AutoMovieArchetypeMeasure.product([0.5, trunk]);
  return {
    points: [
      { x: 0, y: AutoMovieArchetypeMeasure.sum([axis, along]), z },
      { x: dx, y: AutoMovieArchetypeMeasure.sum([axis, dy]), z },
      { x: across, y: axis, z },
      { x: dx, y: AutoMovieArchetypeMeasure.difference(axis, dy), z },
      { x: 0, y: AutoMovieArchetypeMeasure.difference(axis, along), z },
      { x: neg(dx), y: AutoMovieArchetypeMeasure.difference(axis, dy), z },
      { x: neg(across), y: axis, z },
      { x: neg(dx), y: AutoMovieArchetypeMeasure.sum([axis, dy]), z },
    ],
    line: [
      { x: 0, y: axis, z: neg(halfTrunk) },
      { x: 0, y: axis, z: halfTrunk },
    ],
    front: { x: 0, y: 1, z: 0 },
  };
}

/**
 * Named rest-frame barrel sections for wearing cloth, blankets and tack on a quadruped.
 *
 * Every coordinate is a closed-form symbolic expression over the animal's barrel stadium
 * and saddle station, keeping zero unbound internal dimension names.
 */
export function declareQuadrupedWearerRings(
  figure: IQuadrupedFigure,
): NonNullable<IAutoMoviePartAssembly["wearerRings"]> {
  const { trunk } = figure.barrel;
  return {
    croup: barrelRing(figure, AutoMovieArchetypeMeasure.product([-0.25, trunk])),
    barrel: barrelRing(figure, 0),
    saddle: barrelRing(figure, figure.saddle),
    chest: barrelRing(figure, AutoMovieArchetypeMeasure.product([0.25, trunk])),
  };
}
