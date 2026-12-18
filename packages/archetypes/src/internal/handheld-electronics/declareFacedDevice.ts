import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { declareDeviceSlab } from "./declareDeviceSlab";

/**
 * A slab whose whole front is one working face, a tablet's screen or a radio's
 * speaker, held by a power grip over the whole back.
 *
 * @param name The device's readable name.
 * @param face The front's site id.
 */
export function declareFacedDevice<Face extends "screen" | "speaker">(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDevice.Dimension,
    object
  >,
  id: string | undefined,
  name: string,
  face: Face,
): IAutoMovieModelDeclaration<
  "grip" | Face,
  AutoMovieArchetypeDevice.Dimension
> {
  const { width, height, thickness } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDevice.Dimension, number>
  >;
  return {
    ...declareDeviceSlab(dimensions, id, name),
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: thickness,
        length: height,
      },
      {
        id: face,
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: height,
      },
    ],
  };
}
