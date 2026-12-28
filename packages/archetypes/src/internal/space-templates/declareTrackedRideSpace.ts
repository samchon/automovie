import type {
  IAutoMoviePartLeaf,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { RIDE_PLATFORM } from "../environment-declaration/RIDE_PLATFORM";
import { asPartUse } from "./asPartUse";
import { declareCoasterCarPart } from "./declareCoasterCarPart";
import { spaceFrame } from "./spaceFrame";
import { spacePort } from "./spacePort";

/**
 * Compose a tracked amusement ride as a reusable `IAutoMoviePartSpace`.
 *
 * Each ride car is placed once under its own literal occurrence name in
 * `places`, so a staged `IAutoMovieStagingBody` declaring
 * `replaces: { path: [...prefix, car.id], iterations: [] }` cleanly suppresses
 * its static obstacle without coexisting with a duplicate static car.
 *
 * Waiting platforms and optional station/terrain layouts are included alongside
 * the car placements, and the returned space can be nested inside any parent
 * space.
 */
export function declareTrackedRideSpace(
  input: AutoMovieArchetypeEnvironmentRide.ITrackedRideSpaceProps,
): IAutoMoviePartSpace {
  const rawMaterial =
    input.platform.finish?.material ?? RIDE_PLATFORM.finish.material;
  const platformMaterial: string =
    typeof rawMaterial === "string" ? rawMaterial : "concrete";
  const platformDeck: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: input.platform.width,
        height: input.platform.thickness,
        depth: input.platform.length,
      },
      material: platformMaterial,
      weight: { type: "drawing" },
    },
    ports: {
      base: spacePort(0, -input.platform.thickness / 2, 0, "base"),
    },
    sites: {
      top: {
        frame: spaceFrame(0, input.platform.thickness / 2, 0),
        surface: {
          type: "rectangle",
          width: input.platform.width,
          depth: input.platform.length,
        },
      },
    },
  });

  const carPlacements: readonly IAutoMoviePartPlacement[] = input.cars.map(
    (car): IAutoMoviePartPlacement => ({
      name: car.id,
      use:
        car.part !== undefined
          ? asPartUse(car.part)
          : A.use(declareCoasterCarPart()),
      frame: car.frame,
      ...(car.location === undefined ? {} : { location: car.location }),
    }),
  );

  const stationPlacements: readonly IAutoMoviePartPlacement[] = (
    input.stations ?? []
  ).map(
    (station): IAutoMoviePartPlacement => ({
      name: `stops/${station.id}`,
      use: A.use(platformDeck),
      frame: station.frame,
      ...(station.location === undefined ? {} : { location: station.location }),
    }),
  );

  return {
    type: "space",
    id: input.id,
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    places: [...carPlacements, ...stationPlacements, ...(input.places ?? [])],
    ...(input.openings === undefined ? {} : { openings: input.openings }),
    ...(input.children === undefined ? {} : { children: input.children }),
    ...(input.location === undefined ? {} : { location: input.location }),
  };
}
