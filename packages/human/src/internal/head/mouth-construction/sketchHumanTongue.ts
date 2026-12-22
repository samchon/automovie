import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanTongueRest } from "@automovie/interface";

import type { IHumanTongueSection } from "./IHumanTongueSection";
import { humanTongueSections } from "./humanTongueSections";

/**
 * Draw the resting tongue as one loft from its root to its tip, in millimetres.
 *
 * The sketches are the sections that carry its helpers (`humanTongueSections`),
 * so the surface and the helpers share one rest. ESTIMATE: the corners of a
 * sketch lie at 0.72 of its half width and rise, slightly fuller than round.
 */
export function sketchHumanTongue(
  tongue: IAutoMovieHumanTongueRest,
): AutoMovieGeometryLoftAssembly.ISketch {
  const sections: IHumanTongueSection[] = humanTongueSections(tongue);
  const place = ({ share, centre }: IHumanTongueSection, rise: number, z: number): AutoMovieVector3Tuple =>
    [tongue.back + share * (tongue.tip - tongue.back), centre + rise, z];
  return {
    detail: 1.2,
    start: place(sections[0]!, 0, 0),
    end: place(sections.at(-1)!, 0, 0),
    rows: sections.slice(1, -1).map((section): AutoMovieVector3Tuple[] =>
      ROUND.map(([across, up]): AutoMovieVector3Tuple =>
        place(section, up * (up > 0 ? section.up : section.down), across * section.half))),
  };
}

const ROUND: readonly (readonly [across: number, up: number])[] = [
  [1, 0], [0.72, 0.72], [0, 1], [-0.72, 0.72], [-1, 0], [-0.72, -0.72], [0, -1], [0.72, -0.72],
];
