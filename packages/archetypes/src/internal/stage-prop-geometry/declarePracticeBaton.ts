import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { PRACTICE_BATON_COLORS } from "./PRACTICE_BATON_COLORS";

/** One straight round shaft on its butt, held near the butt by one hand. */
export function declarePracticeBaton(
  params: Pick<AutoMovieArchetypePracticeBaton.IParams, "id" | "location" | "colors">,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePracticeBaton.Affordance,
  Dimension
> {
  const diameter = quantity<Dimension>("diameter");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "club",
    name: "baton",
    draw,
    parts: [
      {
        id: "shaft",
        color: params.colors?.shaft ?? PRACTICE_BATON_COLORS.shaft,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, diameter),
          height: quantity<Dimension>("length"),
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: quantity<Dimension>("hold") },
          facing: {
            out: { x: 0, y: 0, z: -1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        aperture: diameter,
        length: quantity<Dimension>("gripLength"),
      },
      {
        id: "face",
        at: {
          part: "shaft",
          align: { y: "max", z: "max" },
          offset: { y: scaled(-1, quantity<Dimension>("sweet")) },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}

type Dimension = AutoMovieArchetypeClub.Dimension;
