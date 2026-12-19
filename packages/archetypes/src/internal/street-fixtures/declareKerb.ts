import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import type { IKerbChoices } from "./IKerbChoices";

/** One block on the ground with its back face at the origin. */
export function declareKerb(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeKerb.Dimension,
    IKerbChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKerb.Affordance,
  AutoMovieArchetypeKerb.Dimension
> {
  const { kind } = dimensions.choices;
  const { height, depth, length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeKerb.Dimension, number>
  >;
  return {
    id,
    name: kind,
    dimensions,
    parts: [
      {
        id: kind,
        color: kind === "kerb" ? "#9a9a96" : "#b8b2a7",
        shape: { type: "box", width: length, height, depth },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: kind, align: { y: "min", z: "min" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "surface",
        at: { part: kind, align: { y: "max" } },
        width: length,
        depth,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: kind, align: { y: "max", z: "max" } },
        length,
      },
    ],
    physics: { mass, material: "concrete" },
  };
}
