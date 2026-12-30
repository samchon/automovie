import type { IAutoMovieProceduralPattern } from "@automovie/interface";

/** The noise that breaks up a wear layer that states none. */
export const WEAR_NOISE: IAutoMovieProceduralPattern.IFractal = Object.freeze({
  layer: 1,
  octaves: 4,
  lacunarity: 2,
  gain: 0.5,
});
