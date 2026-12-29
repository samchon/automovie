import { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import type { AutoMovieEnvironmentRide } from "../../templates/ride/AutoMovieEnvironmentRide";
import type {
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { RIDE_PLATFORM } from "./RIDE_PLATFORM";
import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";
import { asPartUse } from "../primitives/asPartUse";
import { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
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
export function declareRideSpace(
  input: AutoMovieEnvironmentRide.ITrackedRideSpaceProps,
): IAutoMoviePartSpace {
  const track = AutoMovieEnvironmentTrack.section(input.rail);
  const places: IAutoMoviePartPlacement[] = [...AutoMovieEnvironmentFixture.placementSet({
    pieces: input.cars.map((car) => ({
      name: car.id,
      part: car.part,
      along: {
        way: track.id, rest: car.rest,
        ...(car.running === undefined ? {} : { site: car.running }),
      },
      ...(car.location === undefined ? {} : { location: car.location }),
    })),
  })];
  const stops: { id: string; at: number; place: string }[] = [];
  if (input.stations?.length) {
    const { platform } = input;
    const deck: IAutoMoviePartUse = "part" in platform
      ? asPartUse(platform.part)
      : platformDeck(platform);
    for (const station of input.stations) {
      const name = `stops/${station.id}`;
      const placement = {
        name, use: deck,
        ...(station.location === undefined ? {} : { location: station.location }),
      };
      if (station.frame !== undefined) {
        places.push({ ...placement, frame: station.frame });
      } else {
        const { car, boarding, side, edge } = station;
        const gap = station.gap ?? platform.gap;
        places.push({
          ...placement,
          atStop: {
            way: track.id, stop: station.id, car, boarding, side, edge,
            ...(gap === undefined ? {} : { gap }),
          },
        });
      }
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

function platformDeck(platform: AutoMovieEnvironmentRide.IPlatform): IAutoMoviePartUse {
  const { color, roughness, material: rawMaterial } = platform.finish ?? RIDE_PLATFORM.finish;
  const platformMaterial: string =
    typeof rawMaterial === "string" ? rawMaterial : "concrete";
  return { part: {
    type: "leaf",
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
      edge: spacePort(-platform.width / 2, platform.thickness / 2, 0, "base", SPACE_QUATERNIONS.Y_POS_90),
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
  } };
}
