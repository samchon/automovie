import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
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
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeDevice.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRemote.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDevice.Dimension, number>
  >;
  const up: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.75, powers: { height: 1 } }] },
    values,
  );
  return {
    ...declareDeviceSlab(dimensions, id, "remote control"),
    joints: [
      {
        id: "button",
        kind: "button",
        at: {
          part: "body",
          align: { y: "min", z: "max" },
          offset: { y: up },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: [],
      },
    ],
    sites: declareDeviceGrips(dimensions),
  };
}
