import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { sliceHumanSkin } from "../../profile-loft/limb/sliceHumanSkin";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import type { HumanHipSizes } from "./HumanHipSizes";

/**
 * Level measures of the hip: the trunk and both thighs together, as a tailor
 * takes them where the buttocks stand out most.
 *
 * @param level Height of the tape in millimetres.
 * @param parts Sketches already facing the right way.
 * @param reflected Right limbs drawn as left ones. Defaults to reflecting all parts.
 */
export function readHumanHip(
  level: number,
  parts: readonly (readonly (readonly AutoMovieVector3Tuple[])[])[],
  reflected?: readonly (readonly (readonly AutoMovieVector3Tuple[])[])[],
): HumanHipSizes {
  const points: readonly (readonly [number, number])[] = sliceHumanSkin(level, parts, reflected);
  const span = (axis: 0 | 1): number => {
    const places: number[] = points.map((point) => point[axis]);
    return Math.max(...places) - Math.min(...places);
  };
  return [tapeHumanPoints(points), span(0), span(1)];
}
