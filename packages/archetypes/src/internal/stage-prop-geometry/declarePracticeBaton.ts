import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypePracticeBaton } from "../../weapons/AutoMovieArchetypePracticeBaton";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { CLUB_BUILD_SWEET } from "./CLUB_BUILD_SWEET";

/** One straight round shaft on its butt, held near the butt by one hand. */
export function declarePracticeBaton(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypePracticeBaton.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePracticeBaton.Affordance,
  AutoMovieArchetypePracticeBaton.Dimension
> {
  const { length, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypePracticeBaton.Dimension, number>
  >;
  return {
    id,
    name: "baton",
    dimensions,
    parts: [
      {
        id: "shaft",
        color: "#2c2f33",
        shape: {
          type: "cylinder",
          radius: sumArchetypeTerms([0.5, diameter]),
          height: length,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: 0.08 },
          facing: {
            out: { x: 0, y: 0, z: -1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "power",
        aperture: diameter,
        length: 0.12,
      },
      {
        id: "strike",
        kind: "surface",
        direction: "normal",
        at: {
          part: "shaft",
          align: { y: "max", z: "max" },
          offset: { y: -CLUB_BUILD_SWEET },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
