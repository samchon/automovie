import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";

/** A sphere centred on the origin, taken in one hand. */
export function declareWaterPoloBall(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeWaterPoloBall.Dimension>,
  params: AutoMovieArchetypeWaterPoloBall.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWaterPoloBall.Affordance,
  AutoMovieArchetypeWaterPoloBall.Dimension
> {
  const mass = { dimension: "mass" } as const;
  /** A share of the drawn circumference, in metres. */
  const round = (factor: number) => ({ operator: "*", left: { dimension: "circumference" }, right: factor } as const);
  const radius = round(1 / (2 * Math.PI));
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
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "ball" },
        grip: "power",
        aperture: round(1 / Math.PI),
      },
      { id: "top", kind: "surface", at: { part: "ball", align: { y: "max" } } },
    ],
    physics: { mass, material: "rubber" },
  };
}
