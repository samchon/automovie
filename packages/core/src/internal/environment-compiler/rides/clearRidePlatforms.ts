import type {
  IAutoMovieEnvironmentRail,
  IAutoMovieVector3,
} from "@automovie/interface";

import { separateBoxes } from "../../mesh-separation/separateBoxes";
import type { IPlacedPath } from "../../motion-path/IPlacedPath";
import { findPathOverlap } from "../../motion-path/findPathOverlap";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IRideCar } from "./IRideCar";
import type { IRidePlatform } from "./IRidePlatform";

/**
 * Keep every platform clear of the others, of the rails and of every car
 * anywhere on the path.
 */
export function clearRidePlatforms(
  path: IPlacedPath,
  rail: IAutoMovieEnvironmentRail,
  cars: readonly IRideCar[],
  platforms: readonly IRidePlatform[],
  report: (finding: IEnvironmentFinding) => void,
): void {
  const half: number = (rail.gauge + rail.width) / 2;
  // The rails' section, which fills the track as the path sweeps it.
  const swept: ISwept[] = [
    {
      name: "the rails",
      bounds: {
        min: { x: -half, y: -rail.height, z: 0 },
        max: { x: half, y: 0, z: 0 },
      },
    },
  ];
  for (const { source, bounds } of cars)
    if (!swept.some((one): boolean => one.bounds === bounds))
      swept.push({ name: `the box of the car "${source.id}"`, bounds });
  for (const [i, { station, box }] of platforms.entries()) {
    for (const other of platforms.slice(0, i)) {
      const { gap } = separateBoxes(box, other.box);
      if (gap < -ENVIRONMENT_TOUCH)
        refuse(
          station.id,
          -gap,
          `the platform of "${other.station.id}"`,
          "move one of them, or let one station serve both cars",
        );
    }
    for (const { name, bounds } of swept) {
      const overlap = findPathOverlap(path, bounds, box, ENVIRONMENT_TOUCH);
      if (overlap !== null)
        refuse(
          station.id,
          overlap.depth,
          `${name} at ${overlap.distance} m along the path`,
          "widen its gap, shorten it or stop where the track is straighter",
        );
    }
  }

  function refuse(id: string, depth: number, what: string, fix: string): void {
    report({
      kind: "parameter",
      axis: `stations.${id}`,
      value: depth,
      reason: `its platform overlaps ${what} by ${depth} m`,
      fix,
    });
  }
}

/** What the path carries past a platform. */
interface ISwept {
  readonly name: string;
  readonly bounds: { min: IAutoMovieVector3; max: IAutoMovieVector3 };
}
