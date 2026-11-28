import { IAutoMovieLight, IAutoMovieStageLight } from "@automovie/interface";

/*
 * A light placement's kind: its declared `type`, or `"directional"`, the
 * sun-like parallel source, when it is omitted.
 * Parameter light: The staging light placement.
 * Returns: The declared kind or the directional default.
 */
export function lightTypeOf(
  light: IAutoMovieStageLight.IInput,
): IAutoMovieLight["type"] {
  return light.type === undefined ? "directional" : light.type;
}
