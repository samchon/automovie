import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeFoodPortion } from "../../models/props/household/AutoMovieArchetypeFoodPortion";
import { FOOD_PORTION_SIZES } from "./FOOD_PORTION_SIZES";

/** A slab of food standing on its underside at the origin. */
export function createFoodPortionArchetype(
  params: AutoMovieArchetypeFoodPortion.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFoodPortion.Affordance,
  AutoMovieArchetypeFoodPortion.Dimension
> {
  const option = (
    kind: AutoMovieArchetypeFoodPortion.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeFoodPortion.Dimension> => {
    const { width, height, mass } = FOOD_PORTION_SIZES[kind];
    return { figures: { width, height, mass } };
  };
  const draw: IAutoMovieModelDraw<
    AutoMovieArchetypeFoodPortion.Dimension,
    { kind: AutoMovieArchetypeFoodPortion.Kind }
  > = {
    family: "foodPortion",
    units: { width: "m", height: "m", mass: "kg" },
    choices: {
      kind: {
        value: params.kind,
        options: {
          steak: option("steak"),
          piece: option("piece"),
          morsel: option("morsel"),
        },
      },
    },
  };
  const { kind } = params;
  if (!Object.hasOwn(FOOD_PORTION_SIZES, kind))
    return {
      type: "model",
      location: params.location,
      id: params.id ?? String(kind),
      name: String(kind),
      draw,
      parts: [],
      physics: { mass: { dimension: "mass" }, material: "foam" },
    };
  const { width, height, depth, mass } = FOOD_PORTION_SIZES[kind];
  const top = { part: "portion", align: { y: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw,
    parts: [
      {
        id: "portion",
        shape: { type: "box", width, height, depth },
        color: kind === "morsel" ? "#e8d9b0" : "#7a3b2a",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "portion", align: { y: "min" } },
      },
    ],
    sites: [
      { id: "top", kind: "surface", at: top, width, depth },
      {
        id: "base",
        kind: "socket",
        at: { part: "portion", align: { y: "min" } },
      },
      { id: "pick", kind: "socket", at: top },
    ],
    physics: { mass, material: "foam" },
  };
}
