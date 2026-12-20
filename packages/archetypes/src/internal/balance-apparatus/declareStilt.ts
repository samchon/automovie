import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";

/** A foot platform on an upright pole that stands on its tip. */
export function declareStilt(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeStilt.Dimension>,
  params: Pick<AutoMovieArchetypeStilt.IParams, "location" | "id">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStilt.Affordance,
  AutoMovieArchetypeStilt.Dimension
> {
  const height = { dimension: "height" } as const;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const width = { dimension: "width" } as const;
  const platform = { dimension: "platform" } as const;
  const poleDiameter = { dimension: "poleDiameter" } as const;
  const radius = { operator: "*", left: 0.5, right: poleDiameter } as const;

  return {
    type: "model", location: params.location, id: params.id ?? "stilt",
    name: "stilt",
    draw,
    parts: [
      {
        id: "pole",
        color: "#8a6a44",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: "platform", align: { y: "min" } },
        },
      },
      {
        id: "platform",
        color: "#5b4a3a",
        shape: {
          type: "box",
          width,
          height: platform,
          depth: length,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "platform", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "foot",
        kind: "surface",
        at: { part: "platform", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
        width: poleDiameter,
        depth: poleDiameter,
      },
    ],
    physics: { mass, material: "wood" },
  };
}
