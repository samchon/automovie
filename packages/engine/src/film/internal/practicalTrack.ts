import type { AutoMovieLightProperty } from "@automovie/interface";
import { IAutoMovieTrack } from "@automovie/interface";
import { AutoMovieEngineLightChannelProperties } from "../../resolve/AutoMovieEngineLightChannelProperties";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";

/*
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
      pointer: AutoMovieEngineResolve.formatLightPointer(light, property),
      valueType: AutoMovieEngineLightChannelProperties[property].valueType,
    },
    times: [...times],
    values,
    interpolation,
  };
}
