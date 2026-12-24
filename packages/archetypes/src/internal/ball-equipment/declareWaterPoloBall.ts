import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { touching } from "../contact-surfaces/touching";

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
        color: params.color ?? "#edc93b",
        shape: { type: "sphere", radius },
        hollow: params.wall === undefined ? true : { dimension: "wall" },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "ball" },
        grip: "power",
        aperture: diameter,
      },
      { id: "top", kind: "surface", at: { part: "ball", align: { y: "max" } } },
    ]),
    physics: { mass, material: "rubber" },
  };
}
