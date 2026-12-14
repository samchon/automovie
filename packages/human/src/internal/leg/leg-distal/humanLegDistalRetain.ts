import type {
  IAutoMovieHumanFootSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanFootSourceAt } from "../../foot/foot-source/humanFootSourceAt";
import { humanFootSourcePrepare } from "../../foot/foot-source/humanFootSourcePrepare";

/**
 * Retain the unchanged named-thigh-and-later generating authority.
 */
export function humanLegDistalRetain(
  part: IAutoMovieViewPart,
  thigh: number,
): IAutoMovieHumanFootSource.IRegion {
  const last: number = part.stations.at(-1)!;
  if (thigh < part.stations[0]! || thigh >= last)
    throw new Error(
      "The retained distal authority needs its actual named thigh inside the original domain",
    );
  const domain: readonly [number, number] = [thigh, last];
  let original: IAutoMovieHumanFootSource.ISource | undefined;
  return {
    name: part.name,
    axis: part.axis,
    domain,
    at(station: number): IAutoMovieHumanFootSource.IStation {
      if (
        station < domain[0] || station > domain[1]
      )
        throw new Error(
          `${part.name}: query outside retained distal authority [${domain.join(", ")}] mm`,
        );
      original ??= humanFootSourcePrepare(part);
      return humanFootSourceAt(original, station);
    },
  };
}
