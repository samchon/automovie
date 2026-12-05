import type { IAutoMovieAffineCoefficients, IAutoMovieHumanBodyMeasures, IAutoMovieHumanLumbarSection } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST } from "../../body-anatomy/body-breadths/HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST";
import { HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST } from "../../body-anatomy/body-breadths/HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST";
import { humanBodyBoxPlace } from "../../body-anatomy/body-box/humanBodyBoxPlace";

/**
 * The box of a lumbar level at its girth.
 *
 * @param measures A person's resolved measures, for the sex.
 * @param girth The level's taut-tape girth, mm.
 * @returns The level's breadth and depth, mm, whose box's range holds the girth.
 */
export function humanLumbarSectionBox(
  measures: IAutoMovieHumanBodyMeasures,
  girth: number,
): IAutoMovieHumanLumbarSection.IBoxResult {
  const k: 0 | 1 = measures.sex === AutoMovieHumanSex.Female ? 0 : 1;
  const breadth: IAutoMovieAffineCoefficients =
    HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST[k];
  const depth: IAutoMovieAffineCoefficients =
    HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST[k];
  const placed: IBoxPlaced =
    humanBodyBoxPlace(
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
