import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { declareDeviceGrips } from "./declareDeviceGrips";
import { declareDeviceSlab } from "./declareDeviceSlab";

/**
 * A slab with one button three quarters up its front. The button has no stated
 * travel.
 */
export function declareRemote(
  header: Pick<IAutoMovieModelDeclaration<string, AutoMovieArchetypeDevice.Dimension>, "type" | "id" | "location" | "draw">,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRemote.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  return {
    ...declareDeviceSlab(header, "remote control"),
    joints: [
      {
        id: "button",
        kind: "button",
        at: {
          part: "body",
          align: { y: "min", z: "max" },
          offset: { y: { operator: "*", left: 0.75, right: { dimension: "height" } } },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: [],
      },
    ],
    sites: declareDeviceGrips(),
  };
}
