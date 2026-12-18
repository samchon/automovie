import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDimensions,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/**
 * How one hand holds a phone or a remote: a power grip on the back over 60% of
 * the case, centred 40% up it, and a lateral pinch across its width 2 cm above
 * the bottom.
 */
export function declareDeviceGrips(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDevice.Dimension,
    object
  >,
): readonly IAutoMovieModelSite<"grip" | "pinch">[] {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDevice.Dimension, number>
  >;
  const { width, thickness } = values;
  /** A share of the case's height, in metres. */
  const up = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { height: 1 } }] },
      values,
    );
  return [
    {
      id: "grip",
      kind: "handle",
      symmetry: "none",
      at: {
        part: "body",
        align: { y: "min" },
        offset: { y: up(0.4) },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "power",
      aperture: thickness,
      length: up(0.6),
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
