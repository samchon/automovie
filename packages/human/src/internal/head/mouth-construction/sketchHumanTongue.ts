import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTongueRest,
} from "@automovie/interface";

import { HUMAN_MOUTH_ACCURACY } from "../mouth/HUMAN_MOUTH_ACCURACY";
import { HUMAN_TONGUE_ROUND } from "./HUMAN_TONGUE_ROUND";
import type { IHumanTongueSection } from "./IHumanTongueSection";
import { humanMouthCell } from "./humanMouthCell";
import { humanTongueSections } from "./humanTongueSections";

/**
 * Draw the resting tongue as one loft from its root to its tip, in millimetres.
 *
 * The sketches are the sections that carry its helpers (`humanTongueSections`),
 * so the surface and the helpers share one rest.
 *
 * ESTIMATE: the roundest part of a section has 0.6 of its half height as radius.
 *
 * @param tongue The tongue at rest.
 * @param accuracy Greatest distance between the mesh and the tongue, millimetres.
 */
export function sketchHumanTongue(
  tongue: IAutoMovieHumanTongueRest,
  accuracy: number = HUMAN_MOUTH_ACCURACY,
): AutoMovieGeometryLoftAssembly.ISketch {
  const sections: IHumanTongueSection[] = humanTongueSections(tongue);
  const place = (
    { share, centre }: IHumanTongueSection,
    rise: number,
    z: number,
  ): AutoMovieVector3Tuple =>
    [tongue.back + share * (tongue.tip - tongue.back), centre + rise, z];
  return {
    detail: humanMouthCell(0.3 * (tongue.dorsum - tongue.floor), accuracy),
    start: place(sections[0]!, 0, 0),
    end: place(sections.at(-1)!, 0, 0),
    rows: sections.slice(1, -1).map((section): AutoMovieVector3Tuple[] =>
      HUMAN_TONGUE_ROUND.map(([across, up]): AutoMovieVector3Tuple =>
        place(
          section,
          up * (up > 0 ? section.up : section.down),
          across * section.half,
        ),
      ),
    ),
  };
}
