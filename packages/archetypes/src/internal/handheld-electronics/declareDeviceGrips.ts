import type {
  IAutoMovieModelSite,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/**
 * How one hand holds a phone or a remote: a power grip on the back over 60% of
 * the case, centred 40% up it, and a lateral pinch across its width 2 cm above
 * the bottom.
 */
export function declareDeviceGrips(
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"grip" | "pinch">, AutoMovieArchetypeDevice.Dimension>[] {
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  return [
    {
      id: "grip",
      kind: "handle",
      symmetry: "none",
      at: {
        part: "body",
        align: { y: "min" },
        offset: { y: { operator: "*", left: 0.4, right: { dimension: "height" } } },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "power",
      aperture: thickness,
      length: { operator: "*", left: 0.6, right: { dimension: "height" } },
    },
    {
      id: "pinch",
      kind: "handle",
      symmetry: "none",
      at: {
        part: "body",
        align: { y: "min" },
        offset: { y: 0.02 },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "lateral",
      aperture: thickness,
      length: width,
    },
  ];
}
