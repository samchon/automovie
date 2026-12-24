import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeClub.Dimension;

/** One straight round shaft on its butt, held near the butt by one hand. */
export function declarePracticeBaton(
  params: Pick<AutoMovieArchetypePracticeBaton.IParams, "id" | "location">,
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
        color: "#2c2f33",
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
        kind: "handle",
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
        grip: "power",
        aperture: diameter,
        length: quantity<Dimension>("gripLength"),
      },
      {
        id: "strike",
        kind: "surface",
        direction: "normal",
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
