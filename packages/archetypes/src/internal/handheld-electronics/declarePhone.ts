import type {
  IAutoMovieModelDeclaration,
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
  header: Pick<IAutoMovieModelDeclaration<string, AutoMovieArchetypeDevice.Dimension>, "type" | "id" | "location" | "draw">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePhone.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  return {
    ...declareDeviceSlab(header, "smartphone"),
    sites: [
      ...declareDeviceGrips(),
      {
        id: "screen",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: { operator: "*", left: 0.94, right: { dimension: "width" } },
        depth: { operator: "*", left: 0.94, right: { dimension: "height" } },
      },
      {
        id: "lens",
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { y: "min", z: "min" },
          offset: { y: { operator: "*", left: 0.9, right: { dimension: "height" } } },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
      },
    ],
  };
}
