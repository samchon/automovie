import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import type { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";

/** A round base, a shaft up to the mounting height and a luminaire on it. */
export function declareLampPost(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStreetFixture.Dimension>,
  params: { location: IAutoMovieCompilerLocation; id?: string },
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLampPost.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const base = { dimension: "base" } as const;
  const baseHeight = { dimension: "baseHeight" } as const;
  const head = { dimension: "head" } as const;
  const headHeight = { dimension: "headHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const shaft = { operator: "-", left: height, right: baseHeight } as const;
  const radius = (right: typeof base | typeof diameter | typeof head) =>
    ({ operator: "*", left: 0.5, right }) as const;
  const color: string = "#2f3236";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lampPost",
    name: "lamp post",
    draw,
    parts: [
      {
        id: "base",
        color,
        shape: { type: "cylinder", radius: radius(base), height: baseHeight },
      },
      {
        id: "shaft",
        color,
        shape: { type: "cylinder", radius: radius(diameter), height: shaft },
      },
      {
        id: "luminaire",
        color: "#f4f1e0",
        shape: { type: "cylinder", radius: radius(head), height: headHeight },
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
        length: shaft,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
