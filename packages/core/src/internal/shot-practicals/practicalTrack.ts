import {
  IAutoMovieTrack,
  type AutoMovieLightProperty,
} from "@automovie/interface";

import { AutoMovieCoreLightChannelProperties } from "../../resolve/AutoMovieCoreLightChannelProperties";
import { AutoMovieCoreResolve } from "../../resolve/AutoMovieCoreResolve";

/**
 * Build a standard pointer track using the same property widths as admission.
 */
export function practicalTrack(
  light: string,
  property: AutoMovieLightProperty,
  times: readonly number[],
  values: number[],
  interpolation: IAutoMovieTrack["interpolation"],
): IAutoMovieTrack {
  return {
    channel: {
      kind: "pointer",
      pointer: AutoMovieCoreResolve.formatLightPointer(light, property),
      valueType: AutoMovieCoreLightChannelProperties[property].valueType,
    },
    times: [...times],
    values,
    interpolation,
  };
}
