import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWorm } from "../../props/equipment/AutoMovieArchetypeStageWorm";
import { FIELD_IMPLEMENTS_WORM } from "./FIELD_IMPLEMENTS_WORM";
import type { IStageImplementRod } from "./IStageImplementRod";
import { declareStageFieldImplement } from "./declareStageFieldImplement";

/**
 * An iron worm on an ash staff. The staff carries all but the iron's measured
 * weight, which the coil and the socket share by volume.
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
  const { length, shaftDiameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageWorm.Dimension, number>
  >;
  const { iron, socket, socketDiameter, circle, wormMass } =
    FIELD_IMPLEMENTS_WORM;
  const staff: IStageImplementRod = {
    id: "staff",
    color: "#c8a874",
    share: 1 - wormMass / mass,
    radius: shaftDiameter / 2,
    height: length - iron,
  };
  return declareStageFieldImplement({
    id,
    name: "worm",
    dimensions,
    rods: [
      {
        id: "coil",
        color: "#4a4d52",
        radius: circle / 2,
        height: iron - socket,
      },
      {
        id: "socket",
        color: "#4a4d52",
        radius: socketDiameter / 2,
        height: socket,
      },
      staff,
    ],
    held: staff,
    face: "along",
    mass,
  });
}
