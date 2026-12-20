import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/**
 * A device whose whole case is one upright slab, `body`, standing on its bottom
 * edge with its front toward `+Z`. Its contacts are the caller's.
 */
export function declareDeviceSlab(
  header: Pick<IAutoMovieModelDeclaration<string, AutoMovieArchetypeDevice.Dimension>, "type" | "id" | "location" | "draw">,
  name: string,
): IAutoMovieModelDeclaration<never, AutoMovieArchetypeDevice.Dimension> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    ...header,
    name,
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
