import type {
  IAutoMovieFlameCue,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { heskestadFlameHeight } from "../flame-physics/heskestadFlameHeight";
import { MIN_OPEN_DIAMETER } from "./MIN_OPEN_DIAMETER";

/**
 * Check one flame size: positive dimensions, and for an open fire a
 * diameter of at least 0.04 m and a positive Heskestad height.
 */
export function appendFlameSize(
  size: IAutoMovieFlameCue["size"],
  path: string,
  collector: IAutoMovieViolationAppendSink.IPositive,
): void {
  if (size.kind === "small") {
    collector.positive(`${path}.height`, size.height, "small flame height (m)");
    collector.positive(`${path}.radius`, size.radius, "small flame radius (m)");
  } else if (size.kind === "ember")
    collector.positive(`${path}.radius`, size.radius, "ember radius (m)");
  else {
    const heatRelease: number = size.heatRelease;
    const diameter: number = size.diameter;
    collector.positive(
      `${path}.heatRelease`,
      heatRelease,
      "open fire heat release (kW)",
    );
    collector.positive(`${path}.diameter`, diameter, "open fire diameter (m)");
    if (diameter < MIN_OPEN_DIAMETER)
      collector.push(
        "range",
        `${path}.diameter`,
        `open fire diameter must be at least ${MIN_OPEN_DIAMETER} m, where its puffing frequency reaches the 7.5 Hz the light key grid resolves`,
        diameter,
      );
    else if (
      heatRelease > 0 &&
      heskestadFlameHeight(heatRelease, diameter) <= 0
    )
      collector.push(
        "range",
        `${path}.heatRelease`,
        "open fire Heskestad height 0.235 Q^0.4 - 1.02 D must be positive",
        heatRelease,
      );
  }
}
