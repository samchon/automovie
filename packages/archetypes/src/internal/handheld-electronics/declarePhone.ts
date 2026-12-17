import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypePhone } from "../../props/instrument/AutoMovieArchetypePhone";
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
  const { width, height } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDevice.Dimension, number>
  >;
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
        width: width * 0.94,
        depth: height * 0.94,
      },
      {
        id: "lens",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "min", z: "min" },
          offset: { y: height * 0.9 },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
      },
    ],
  };
}
