import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { touching } from "../contact-surfaces/touching";

/** One upright steel pipe. */
export function declareBollard(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStreetFixture.Dimension>,
  params: { location?: IAutoMovieCompilerLocation; id?: string },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBollard.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bollard",
    name: "bollard",
    draw,
    parts: [
      {
        id: "shaft",
        color: "#e2b714",
        surface: "steel",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: diameter },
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
    sites: touching([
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
    ]),
    physics: { mass, material: "steel", rests: "steel" },
  };
}
