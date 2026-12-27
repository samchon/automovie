import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFoodPortion } from "../../models/props/household/AutoMovieArchetypeFoodPortion";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { FOOD_PORTION_COLORS } from "./FOOD_PORTION_COLORS";
import { FOOD_PORTION_SIZES } from "./FOOD_PORTION_SIZES";

/** A slab of food standing on its underside at the origin. */
export function createFoodPortionArchetype(
  params: AutoMovieArchetypeFoodPortion.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFoodPortion.Affordance,
  Dimension
> {
  const { kind, location, id, squeeze, color = FOOD_PORTION_COLORS[kind] } =
    params;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const draw: IAutoMovieModelDraw<
    Dimension,
    { kind: AutoMovieArchetypeFoodPortion.Kind }
  > = {
    ...authoredDraw<Dimension>(
      "foodPortion",
      { width: "m", height: "m", depth: "m", mass: "kg" },
      { ...FOOD_PORTION_SIZES[kind], ...params.fixed },
      undefined,
    ),
    choices: {
      kind: { value: kind, options: { steak: {}, piece: {}, morsel: {} } },
    },
  };
  const top = { part: "portion", align: { y: "max" } } as const;
  return {
    type: "model",
    location,
    id: id ?? kind,
    name: kind,
    draw,
    parts: [
      {
        id: "portion",
        shape: { type: "box", width, height, depth },
        color,
        roughness: SURFACE_ROUGHNESS.cookedFood,
        ...(squeeze === undefined ? {} : { yields: squeeze }),
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "portion", align: { y: "min" } },
      },
    ],
    sites: touching([
      { id: "top", at: top, width, depth },
      {
        id: "rest",
        at: { part: "portion", align: { y: "min" } },
      },
      { id: "pick", at: top },
    ]),
    physics: { mass: quantity("mass"), material: "food" },
  };
}

type Dimension = AutoMovieArchetypeFoodPortion.Dimension;
