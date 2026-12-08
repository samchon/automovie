import type { IAutoMovieHumanArmSources } from "@automovie/interface";

import { HUMAN_ARM_SOURCES_FINGERS } from "./HUMAN_ARM_SOURCES_FINGERS";

/**
 * Enumerate the same digit keys the source factories use, without preparing
 * geometry.
 */
export function humanArmSourcesNames(
  side: IAutoMovieHumanArmSources.IInput["side"],
): string[] {
  return [
    ...HUMAN_ARM_SOURCES_FINGERS.map(
      (finger: "Index" | "Middle" | "Ring" | "Little"): string =>
        `finger.${side}.${finger.toLowerCase()}`,
    ),
    `thumb.${side}`,
  ];
}
