import type {
  IAutoMovieColor,
  IAutoMovieProceduralSurface,
  IAutoMovieSampleProceduralSurface,
} from "@automovie/interface";

import { proceduralPattern } from "./proceduralPattern";
import { samplePoint } from "./samplePoint";

export function sampleProceduralSurface(
  props: IAutoMovieSampleProceduralSurface.IProps,
): IAutoMovieSampleProceduralSurface.IResult {
  const surface: IAutoMovieProceduralSurface = props.surface;
  const point: [number, number, number] = samplePoint(props);
  const value: number = proceduralPattern(surface, point);
  const [low, high]: [IAutoMovieColor, IAutoMovieColor] = surface.colors;
  const color: IAutoMovieColor = {
    r: low.r + value * (high.r - low.r),
    g: low.g + value * (high.g - low.g),
    b: low.b + value * (high.b - low.b),
    a: null,
    hex: null,
  };
  return {
    color,
    roughness:
      surface.roughness.atZero +
      value * (surface.roughness.atOne - surface.roughness.atZero),
    height: value * surface.relief,
    value,
  };
}
