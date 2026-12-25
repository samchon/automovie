import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { CarDimension } from "./CarDimension";
import type { ICarLayout } from "./ICarLayout";

/** The thickness of the side panel the rear arches are cut in. */
export function thickenCarFlank(
  l: ICarLayout,
): IAutoMovieModelDeclaration.IBind<number, CarDimension> {
  return l.body.rear === "bed"
    ? difference(l.half, scaled(0.5, l.d.bedWidth))
    : l.body.rear === "room"
      ? l.build.sheet.wall
      : l.build.sheet.skin;
}
