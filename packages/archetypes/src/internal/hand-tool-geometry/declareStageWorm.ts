import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { FIELD_IMPLEMENTS_WORM } from "./FIELD_IMPLEMENTS_WORM";
import type { IStageImplementRod } from "./IStageImplementRod";
import { declareStageFieldImplement } from "./declareStageFieldImplement";

/**
 * An iron worm on an ash staff. The coil and the socket together carry the iron's
 * measured weight, shared by volume, and the staff the rest of the total.
 */
export function declareStageWorm(
  params: AutoMovieArchetypeStageWorm.IParams,
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWorm.Affordance,
  LongImplementDrawDimension
> {
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const { iron, socket, socketDiameter, circle, wormMass } =
    FIELD_IMPLEMENTS_WORM;
  const staff: IStageImplementRod = {
    id: "staff",
    color: "#c8a874",
    radius: { operator: "*", left: 0.5, right: { dimension: "shaftDiameter" } },
    height: { operator: "-", left: length, right: iron },
  };
  return declareStageFieldImplement({
    id: params.id,
    location: params.location,
    name: "worm",
    draw,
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
    shares: [{ parts: ["coil", "socket"], mass: wormMass }],
  });
}
