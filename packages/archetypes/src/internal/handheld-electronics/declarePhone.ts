import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { declareDeviceGrips } from "./declareDeviceGrips";
import { declareDeviceSlab } from "./declareDeviceSlab";

/**
 * A slab whose front is glass over 94% of its width and height, with the camera
 * lens 90% up its back.
 */
export function declarePhone(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDevice.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePhone.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDevice.Dimension, number>
  >;
  /** A sum of drawn figures, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeDevice.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  return {
    ...declareDeviceSlab(dimensions, id, "smartphone"),
    sites: [
      ...declareDeviceGrips(dimensions),
      {
        id: "screen",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: sum({ factor: 0.94, powers: { width: 1 } }),
        depth: sum({ factor: 0.94, powers: { height: 1 } }),
      },
      {
        id: "lens",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "min", z: "min" },
          offset: { y: sum({ factor: 0.9, powers: { height: 1 } }) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
      },
    ],
  };
}
