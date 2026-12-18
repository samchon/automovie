import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeIcePatch } from "../../models/sport/field/AutoMovieArchetypeIcePatch";

/** A level slab of freshwater ice with its upper face at Y = 0. */
export function declareIcePatch(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeIcePatch.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<"surface", AutoMovieArchetypeIcePatch.Dimension> {
  const { width, length, thickness } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeIcePatch.Dimension, number>
  >;
  return {
    id,
    name: "level ice patch",
    dimensions,
    parts: [
      {
        id: "ice",
        color: "#b6d7eb",
        surface: "ice",
        shape: { type: "box", width, height: thickness, depth: length },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "ice", align: { y: "max" } } },
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        materialPart: "ice",
        at: { part: "ice", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    // USACE EM 1110-2-1612, section 2-2: freshwater ice at 0 °C.
    physics: { density: 916.8, material: "ice" },
  };
}
