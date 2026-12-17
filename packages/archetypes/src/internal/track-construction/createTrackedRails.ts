import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelElement,
  IAutoMovieModelSite,
  IAutoMovieTrackedRide,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/** Each coarse rail's width and height, metres, its top at path height. */
const RAIL = { width: 0.1, height: 0.12 };

/** Two drawn rails along a ride's path, with a site at the car and each stop. */
export function createTrackedRails({
  path,
  rest,
  stops,
  gauge = 1.2,
}: IAutoMovieTrackedRide): AutoMovieArchetype.IAdmission<
  AutoMovieArchetype<string, "gauge", null>
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<"gauge">({
    family: "tracked-ride",
    units: { gauge: "m" },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile<string, "gauge", null>({
    name: "Tracked ride rails",
    dimensions: dimensions.value,
    derived: { gauge },
    parts: (
      [
        ["right", -gauge / 2],
        ["left", gauge / 2],
      ] as const
    ).map(
      ([id, x]): IAutoMovieModelElement => ({
        id,
        shape: {
          type: "track",
          path,
          section: [
            { x: x - RAIL.width / 2, y: -RAIL.height },
            { x: x + RAIL.width / 2, y: -RAIL.height },
            { x: x + RAIL.width / 2, y: 0 },
            { x: x - RAIL.width / 2, y: 0 },
          ],
          segments: 32,
        },
        color: "#696f7d",
        roughness: 0.52,
      }),
    ),
    sites: [
      stationOf("rest", rest),
      ...Object.entries(stops).map(([name, distance]) =>
        stationOf(`stops/${name}`, distance),
      ),
    ],
    physics: null,
  });
}

/** A car's frame on the path: +Z along it and +Y above the rails. */
function stationOf(id: string, distance: number): IAutoMovieModelSite {
  return {
    id,
    kind: "socket",
    at: {
      part: "right",
      station: { distance },
      facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
    },
  };
}
