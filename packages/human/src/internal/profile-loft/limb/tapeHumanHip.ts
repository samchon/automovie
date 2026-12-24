import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { sliceHumanSkin } from "./sliceHumanSkin";
import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Level tape round the hip: the trunk and both thighs together, as a tailor
 * takes it where the buttocks stand out most.
 *
 * @param level Height of the tape in millimetres.
 * @param parts Sketches of the trunk and of the left leg. The right side reflects the left.
 */
export function tapeHumanHip(level: number, parts: readonly (readonly (readonly AutoMovieVector3Tuple[])[])[]): number {
  return tapeHumanPoints(sliceHumanSkin(level, parts));
}
