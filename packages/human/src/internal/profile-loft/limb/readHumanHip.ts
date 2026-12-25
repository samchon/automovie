import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanHipSizes } from "./HumanHipSizes";
import { sliceHumanSkin } from "./sliceHumanSkin";
import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Level measures of the hip: the trunk and both thighs together, as a tailor
 * takes them where the buttocks stand out most.
 *
 * @param level Height of the tape in millimetres.
 * @param parts Sketches of the trunk and of the left leg. The right side reflects the left.
 */
export function readHumanHip(level: number, parts: readonly (readonly (readonly AutoMovieVector3Tuple[])[])[]): HumanHipSizes {
  const points: readonly (readonly [number, number])[] = sliceHumanSkin(level, parts);
  const span = (axis: 0 | 1): number => {
    const places: number[] = points.map((point) => point[axis]);
    return Math.max(...places) - Math.min(...places);
  };
  return [tapeHumanPoints(points), span(0), span(1)];
}
