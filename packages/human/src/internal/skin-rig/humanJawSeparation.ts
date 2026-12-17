import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

import { humanJawCircleDistance } from "./humanJawCircleDistance";

/** Absolute 3D ruler distance, including the neutral interedge offset. */
export function humanJawSeparation(
  jaw: IAutoMovieHumanPreparedSkinJaw,
  flexion: number,
): number {
  if (jaw.type === "chord")
    throw new Error("The jaw has no registered upper incisal edge.");
  if (!(flexion >= 0 && flexion <= jaw.flexionLimit))
    throw new RangeError("Flexion exceeds the registered range.");
  if (flexion === 0) return jaw.neutral;
  if (flexion === jaw.flexionLimit) return jaw.maximum;
  return humanJawCircleDistance(jaw, flexion * (Math.PI / 180));
}
