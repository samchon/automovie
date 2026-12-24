import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { STREET_COLORS } from "./STREET_COLORS";

/**
 * A round base, a shaft that tapers up to the mounting height and a luminaire
 * on it.
 */
export function declareLampPost(
  draw: IAutoMovieModelDraw<Dimension>,
  params: {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    colors?: Readonly<Partial<Record<AutoMovieArchetypeLampPost.Colored, string>>>;
  },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLampPost.Affordance,
  Dimension
> {
  const baseHeight = quantity<Dimension>("baseHeight");
  const diameter = quantity<Dimension>("diameter");
  const shaft = difference(quantity<Dimension>("height"), baseHeight);
  const colors: Readonly<Record<AutoMovieArchetypeLampPost.Colored, string>> = {
    ...STREET_COLORS.lampPost,
    ...params.colors,
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lampPost",
    name: "lamp post",
    draw,
    relations: [{ type: "on", things: ["shaft"], of: "base" }],
    parts: [
      {
        id: "base",
        color: colors.post,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("base")),
          height: baseHeight,
        },
      },
      {
        id: "shaft",
        color: colors.post,
        shape: {
          type: "loft",
          outer: [
            { y: 0, radius: scaled(0.5, diameter) },
            { y: shaft, radius: scaled(0.5, quantity<Dimension>("top")) },
          ],
        },
      },
      {
        id: "luminaire",
        color: colors.luminaire,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity<Dimension>("head")),
          height: quantity<Dimension>("headHeight"),
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "shaft", align: { y: "min" } },
      },
      {
        parent: { part: "shaft", align: { y: "max" } },
        child: { part: "luminaire", align: { y: "min" } },
      },
    ],
    sites: touching([
      {
        id: "post",
        symmetry: "round",
        at: {
          part: "shaft",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: shaft,
      },
      { id: "light", direction: "along", at: { part: "luminaire" } },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Dimension = AutoMovieArchetypeStreetFixture.Dimension;
