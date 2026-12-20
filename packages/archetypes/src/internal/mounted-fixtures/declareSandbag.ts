import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";

/** A laid bag, stepped on or over and lifted by the top edges of its ends. */
export function declareSandbag(
  params: AutoMovieArchetypeSandbag.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeObstacle.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSandbag.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const grasp = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "sandbag",
    name: "sandbag",
    draw,
    parts: [
      {
        id: "sandbag",
        color: "#b8a47a",
        shape: { type: "box", width: length, height, depth: width },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "sandbag", align: { y: "min", z: "min" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "surface",
        at: { part: "sandbag", align: { y: "max" } },
        width: length,
        depth: width,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: "sandbag", align: { y: "max", z: "max" } },
        length,
      },
      {
        id: "leftEnd",
        kind: "handle",
        symmetry: "none",
        grip: "power",
        at: {
          part: "sandbag",
          align: { x: "max", y: "max" },
          facing: grasp,
        },
        length: width,
      },
      {
        id: "rightEnd",
        kind: "handle",
        symmetry: "none",
        grip: "power",
        at: {
          part: "sandbag",
          align: { x: "min", y: "max" },
          facing: grasp,
        },
        length: width,
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
