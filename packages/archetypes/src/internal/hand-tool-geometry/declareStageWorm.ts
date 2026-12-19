import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { combine } from "../model-laws/combine";
import { FIELD_IMPLEMENTS_WORM } from "./FIELD_IMPLEMENTS_WORM";
import type { IStageImplementRod } from "./IStageImplementRod";
import { declareStageFieldImplement } from "./declareStageFieldImplement";

/**
 * An iron worm on an ash staff. The coil and the socket together carry the iron's
 * measured weight, shared by volume, and the staff the rest of the total.
 */
export function declareStageWorm(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageWorm.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWorm.Affordance,
  AutoMovieArchetypeStageWorm.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageWorm.Dimension, number>
  >;
  const { mass } = values;
  const { iron, socket, socketDiameter, circle, wormMass } =
    FIELD_IMPLEMENTS_WORM;
  const staff: IStageImplementRod = {
    id: "staff",
    color: "#c8a874",
    radius: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 0.5, powers: { shaftDiameter: 1 } }] },
      values,
    ),
    height: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 1, powers: { length: 1 } }, { factor: -iron }] },
      values,
    ),
  };
  return declareStageFieldImplement({
    id,
    name: "worm",
    dimensions,
    rods: [
      {
        id: "coil",
        color: "#4a4d52",
        radius: combine([0.5, circle]),
        height: combine([1, iron], [-1, socket]),
      },
      {
        id: "socket",
        color: "#4a4d52",
        radius: combine([0.5, socketDiameter]),
        height: socket,
      },
      staff,
    ],
    held: staff,
    face: "along",
    mass,
    shares: [{ parts: ["coil", "socket"], mass: wormMass }],
  });
}
