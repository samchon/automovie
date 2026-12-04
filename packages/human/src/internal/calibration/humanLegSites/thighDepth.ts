import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";

import { THIGH_DEPTH_ON_THIGH } from "./THIGH_DEPTH_ON_THIGH";

export function thighDepth(measures: IAutoMovieHumanBodyMeasures): number {
  const fit: IThighDepthFit =
    THIGH_DEPTH_ON_THIGH[measures.sex === AutoMovieHumanSex.Female ? 0 : 1];
  return fit.a + fit.b * measures.thighCircumference;
}

interface IThighDepthFit {
  readonly a: number;
  readonly b: number;
}
