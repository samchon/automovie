import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/**
 * A device whose whole case is one upright slab, `body`, standing on its bottom
 * edge with its front toward `+Z`. Its contacts are the caller's.
 */
export function declareDeviceSlab(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDevice.Dimension,
    object
  >,
  id: string | undefined,
  name: string,
): IAutoMovieModelDeclaration<never, AutoMovieArchetypeDevice.Dimension> {
  const { width, height, thickness, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDevice.Dimension, number>
  >;
  return {
    id,
    name,
    dimensions,
    parts: [
      {
        id: "body",
        shape: { type: "box", width, height, depth: thickness },
        color: "#2c2f33",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
