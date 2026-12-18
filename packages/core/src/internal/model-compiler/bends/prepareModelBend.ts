import type { IAutoMovieModelBend } from "@automovie/interface";

import { pinnedElasticaCurvature } from "../../elastic-curves/pinnedElastica/pinnedElasticaCurvature";
import { preparePinnedElasticaParameter } from "../../elastic-curves/pinnedElastica/preparePinnedElasticaParameter";
import type { IModelBend } from "./IModelBend";

/**
 * Decide the links of a bending bar and how far each hinge turns.
 *
 * - Links are halved while longer than the stated length, at most the stated
 *   number of times, as `Curve3D::_bake_segment3d_even_length` of Godot
 *   `7c97c29779` (`scene/resources/curve.cpp`) does. Halves of a straight bar are
 *   equally long, so all halve together.
 * - A hinge between two links turns by the curvature times the mean length of the
 *   two: `_set_joint_rod_stiffnesses_from_rigidities` of Newton `f895949fd4`
 *   (`newton/_src/sim/builder.py`) gives it the stiffness `R / L`, with which the
 *   moment `R * curvature` turns it that far.
 * - The greatest curvature is the one at the middle of the elastica whose ends are
 *   pressed to the stated share of its length.
 *
 * @throws {Error} If a stated length or share is out of its range.
 */
export function prepareModelBend(bend: IAutoMovieModelBend): IModelBend {
  const { length, shortest, longest, halvings } = bend;
  for (const [name, value] of Object.entries({ length, longest }))
    if (!(value > 0 && value < Infinity))
      throw new Error(`its ${name} of ${value} is not a positive finite length`);
  if (!(shortest > 0 && shortest < 1))
    throw new Error(`its shortest share of ${shortest} is not between 0 and 1`);
  if (!(Number.isSafeInteger(halvings) && halvings >= 0))
    throw new Error(`it cannot be halved ${halvings} times`);
  let links: number = 1;
  for (let i: number = 0; i < halvings && length / links > longest; ++i)
    links *= 2;
  const link: number = length / links;
  const curvature: number = pinnedElasticaCurvature(
    preparePinnedElasticaParameter()(shortest),
    length,
  );
  return {
    declared: bend,
    links,
    link,
    turn: (curvature * link * 180) / Math.PI,
  };
}
