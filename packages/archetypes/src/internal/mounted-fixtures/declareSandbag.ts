import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";

/** A laid bag, stepped on or over and lifted by the top edges of its ends. */
export function declareSandbag(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSandbag.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSandbag.Affordance,
  AutoMovieArchetypeSandbag.Dimension
> {
  const { length, height, width, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSandbag.Dimension, number>
  >;
  const grasp = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  return {
    id,
    name: "sandbag",
    dimensions,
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
