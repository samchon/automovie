import type { IAutoMovieAffineCoefficients, IAutoMovieHumanBodyMeasures, IAutoMovieHumanLumbarSection } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { AutoMovieHumanBodyBox } from "../../../generation/AutoMovieHumanBodyBox";
import { AutoMovieHumanBodyBreadths } from "../../../generation/AutoMovieHumanBodyBreadths";

export function box(
  measures: IAutoMovieHumanBodyMeasures,
  girth: number,
): IAutoMovieHumanLumbarSection.IBoxResult {
  const k: 0 | 1 = measures.sex === AutoMovieHumanSex.Female ? 0 : 1;
  const breadth: IAutoMovieAffineCoefficients =
    AutoMovieHumanBodyBreadths.WAIST_BREADTH_ON_WAIST[k];
  const depth: IAutoMovieAffineCoefficients =
    AutoMovieHumanBodyBreadths.WAIST_DEPTH_ON_WAIST[k];
  const placed: IBoxPlaced =
    AutoMovieHumanBodyBox.place(
      { breadth: undefined, depth: undefined, girth },
      girth,
      (g: number): number => breadth.a + breadth.b * g,
      (g: number): number => depth.a + depth.b * g,
    );
  return { breadth: placed.breadth, depth: placed.depth };
}

interface IBoxPlaced {
  breadth: number;
  depth: number;
  girth: number;
}
