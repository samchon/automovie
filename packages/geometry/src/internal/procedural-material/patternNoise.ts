import type { IAutoMovieProceduralPattern } from "@automovie/interface";

/** Copy only the octave settings, even for a builder with extra options. */
export function patternNoise(
  props: IAutoMovieProceduralPattern.IFractal,
  at: IAutoMovieProceduralPattern.IPlace,
  layer: number = props.layer,
): IAutoMovieProceduralPattern.INoise {
  return {
    type: "noise",
    layer,
    octaves: props.octaves,
    gain: props.gain,
    lacunarity: props.lacunarity,
    at,
  };
}
