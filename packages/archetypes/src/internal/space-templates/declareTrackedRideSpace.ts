import type {
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { RIDE_PLATFORM } from "../environment-declaration/RIDE_PLATFORM";
import { declareRideSection } from "../environment-declaration/declareRideSection";
import { asPartUse } from "./asPartUse";
import { declareCoasterCarPart } from "../ride-vehicles/declareCoasterCarPart";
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
  const track = declareRideSection(input.rail);
  const places: IAutoMoviePartPlacement[] = [];
  let defaultCar: IAutoMoviePartUse | undefined;
  for (const car of input.cars)
    places.push({
      name: car.id,
      use: car.part === undefined
        ? (defaultCar ??= A.use(declareCoasterCarPart()))
        : asPartUse(car.part),
      along: {
        way: track.id,
        rest: car.rest,
        ...(car.running !== undefined
          ? { site: car.running }
          : car.part === undefined ? { site: "running" } : {}),
      },
      ...(car.location === undefined ? {} : { location: car.location }),
    });
  const stops: { id: string; at: number; place: string }[] = [];
  if (input.stations?.length) {
    const deck = platformDeck(input.platform);
    for (const station of input.stations) {
      const name = `stops/${station.id}`;
      places.push({
        name, use: deck, frame: station.frame,
        ...(station.location === undefined ? {} : { location: station.location }),
      });
      if (station.at !== undefined)
        stops.push({ id: station.id, at: station.at, place: name });
    }
  }
  if (input.places) places.push(...input.places);
  return {
    type: "space",
    id: input.id,
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    ways: [{
      id: track.id, way: input.path, sections: [track],
      ...(stops.length === 0 ? {} : { stops }),
    }],
    places,
    ...(input.openings === undefined ? {} : { openings: input.openings }),
    ...(input.children === undefined ? {} : { children: input.children }),
    ...(input.location === undefined ? {} : { location: input.location }),
  };
}

function platformDeck(platform: AutoMovieArchetypeEnvironmentRide.IPlatform): IAutoMoviePartUse {
  const { color, roughness, material: rawMaterial } = platform.finish ?? RIDE_PLATFORM.finish;
  const platformMaterial: string =
    typeof rawMaterial === "string" ? rawMaterial : "concrete";
  return A.use(A.leaf({
    element: {
      shape: {
        type: "box",
        width: platform.width,
        height: platform.thickness,
        depth: platform.length,
      },
      material: platformMaterial,
      color,
      ...(roughness === undefined ? {} : { roughness }),
      weight: { type: "drawing" },
    },
    ports: {
      base: spacePort(0, -platform.thickness / 2, 0, "base"),
    },
    sites: {
      top: {
        frame: spaceFrame(0, platform.thickness / 2, 0),
        surface: {
          type: "rectangle",
          width: platform.width,
          depth: platform.length,
        },
      },
    },
  }));
}
