import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { touching } from "../contact-surfaces/touching";
import { WATER_POLO_BALL_COLOR } from "./WATER_POLO_BALL_COLOR";

/** A sphere centred on the origin, taken in one hand. */
export function declareWaterPoloBall(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeWaterPoloBall.Dimension>,
  params: AutoMovieArchetypeWaterPoloBall.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWaterPoloBall.Affordance,
  AutoMovieArchetypeWaterPoloBall.Dimension
> {
  const mass = { dimension: "mass" } as const;
  const diameter = { dimension: "diameter" } as const;
  const radius = { operator: "*", left: diameter, right: 0.5 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "waterPoloBall",
    name: "water polo ball",
    draw,
    parts: [
      {
        id: "ball",
        color: params.color ?? WATER_POLO_BALL_COLOR,
        shape: { type: "sphere", radius },
        hollow: params.wall === undefined ? true : { dimension: "wall" },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: { part: "ball" },
        aperture: diameter,
      },
      { id: "top", at: { part: "ball", align: { y: "max" } } },
    ]),
    physics: { mass, material: "rubber" },
  };
}
