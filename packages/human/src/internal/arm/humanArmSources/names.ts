import type { IAutoMovieHumanArmSources } from "@automovie/interface";

import { FINGERS } from "./FINGERS";

export function names(
  side: IAutoMovieHumanArmSources.IInput["side"],
): string[] {
  return [
    ...FINGERS.map(
      (finger: "Index" | "Middle" | "Ring" | "Little"): string =>
        `finger.${side}.${finger.toLowerCase()}`,
    ),
    `thumb.${side}`,
  ];
}
