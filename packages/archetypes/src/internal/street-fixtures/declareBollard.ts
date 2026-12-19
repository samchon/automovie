import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import type { IStreetFixtureChoices } from "./IStreetFixtureChoices";

/** One upright steel pipe. */
export function declareBollard(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStreetFixture.Dimension,
    IStreetFixtureChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBollard.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const { height, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBollard.Dimension, number>
  >;
  return {
    id,
    name: `bollard ${dimensions.choices.model}`,
    dimensions,
    parts: [
      {
        id: "shaft",
        color: "#e2b714",
        surface: "steel",
        shape: {
          type: "cylinder",
          radius: AutoMovieCoreModelCompiler.derive(
            { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
            { diameter },
          ),
          height,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "shaft", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "post",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "shaft",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: height,
      },
      {
        id: "top",
        kind: "surface",
        at: { part: "shaft", align: { y: "max" } },
        width: diameter,
        depth: diameter,
      },
    ],
    physics: { mass, material: "steel", rests: "steel" },
  };
}
