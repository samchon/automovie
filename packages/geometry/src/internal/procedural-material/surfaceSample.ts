import type {
  IAutoMovieColor,
  IAutoMovieProceduralSurface,
  IAutoMovieSampleProceduralSurface,
} from "@automovie/interface";

import type { ProceduralPoint } from "./ProceduralPoint";
import type { ProceduralSeed } from "./ProceduralSeed";
import { lerp } from "./lerp";
import { proceduralPattern } from "./proceduralPattern";

/** Derive all surface channels from one point in sampling-space metres. */
export function surfaceSample(
  surface: IAutoMovieProceduralSurface,
  point: ProceduralPoint,
  seed: ProceduralSeed = surface.seed,
): IAutoMovieSampleProceduralSurface.IResult {
  const value: number = proceduralPattern(surface, point, seed);
  const [low, high]: [IAutoMovieColor, IAutoMovieColor] = surface.colors;
  const { atZero, atOne }: IAutoMovieProceduralSurface.IRoughness =
    surface.roughness;
  function channel(a: number, b: number): number {
    return value === 0 ? a : value === 1 ? b : lerp(a, b, value);
  }
  return {
    color: {
      r: channel(low.r, high.r),
      g: channel(low.g, high.g),
      b: channel(low.b, high.b),
      a: null,
      hex: null,
    },
    roughness: channel(atZero, atOne),
    height: value * surface.relief,
    value,
  };
}
