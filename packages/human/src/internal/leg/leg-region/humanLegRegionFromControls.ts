import type {
  IAutoMovieHumanFootSource,
  IAutoMovieHumanSiteControls,
} from "@automovie/interface";

import { humanFootSourceAt } from "../../foot/foot-source/humanFootSourceAt";
import { humanFootSourceFromControls } from "../../foot/foot-source/humanFootSourceFromControls";

/** Bounded ankle-region contact capability directly from shared local controls, without a complete leg. */
export function humanLegRegionFromControls(
  prepared: IAutoMovieHumanSiteControls.IOutput,
): IAutoMovieHumanFootSource.IRegion {
  const controls: IAutoMovieHumanSiteControls.IControls | null =
    prepared.controls;
  if (controls === null)
    throw new Error(
      "The actual distal leg controls are unavailable: " +
        JSON.stringify(prepared.diagnostics),
    );
  const original: IAutoMovieHumanFootSource.ISource =
    humanFootSourceFromControls(prepared);
  const domain: readonly [number, number] = [
    controls.scalars.stations[0]!,
    controls.scalars.stations.at(-1)!,
  ];
  return {
    name: controls.input.name,
    axis: controls.axis,
    domain,
    at(station: number): IAutoMovieHumanFootSource.IStation {
      if (
        station < domain[0] || station > domain[1]
      )
        throw new Error(
          `${controls.input.name}: query outside retained distal authority [${domain.join(", ")}] mm`,
        );
      return humanFootSourceAt(original, station);
    },
  };
}
