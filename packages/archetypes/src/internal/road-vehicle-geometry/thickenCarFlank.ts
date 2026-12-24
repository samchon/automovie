import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { CAR_RECIPE_VAN_WALL } from "./CAR_RECIPE_VAN_WALL";
import { CAR_SHEETS } from "./CAR_SHEETS";
import type { CarDimension } from "./CarDimension";
import type { ICarLayout } from "./ICarLayout";

/** The thickness of the side panel the rear arches are cut in. */
export function thickenCarFlank(
  l: ICarLayout,
): IAutoMovieModelDeclaration.IBind<number, CarDimension> {
  return l.kind === "pickup"
    ? difference(l.half, scaled(0.5, l.d.bedWidth))
    : l.kind === "van"
      ? CAR_RECIPE_VAN_WALL
      : CAR_SHEETS.skin;
}
