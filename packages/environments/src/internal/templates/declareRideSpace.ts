import type { IAutoMoviePartSpace } from "@automovie/interface";

import { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import type { AutoMovieEnvironmentRide } from "../../templates/ride/AutoMovieEnvironmentRide";
import { RIDE_PLATFORM } from "./RIDE_PLATFORM";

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
  const pieces: AutoMovieEnvironmentFixture.IPlacementSet["pieces"][number][] =
    input.cars.map((car) => ({
      name: car.id,
      part: car.part,
      along: {
        way: track.id, rest: car.rest,
        ...(car.running === undefined ? {} : { site: car.running }),
      },
      ...(car.location === undefined ? {} : { location: car.location }),
    }));
  const stops: { id: string; at: number; place: string }[] = [];
  if (input.stations?.length) {
    const { platform } = input;
    const deck = platform && platformDeck(platform);
    for (const station of input.stations) {
      const name = `stops/${station.id}`;
      const placement = {
        name, part: deck,
        ...(station.location === undefined ? {} : { location: station.location }),
      };
      if (station.frame !== undefined) {
        pieces.push({ ...placement, frame: station.frame });
      } else {
        const { car, boarding, side, edge } = station;
        const gap = station.gap ?? platform?.gap;
        pieces.push({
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
  const places = AutoMovieEnvironmentFixture.placementSet({ pieces });
  return AutoMovieEnvironmentSpace.compose({
    id: input.id,
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    ways: [{
      id: track.id, way: input.path, sections: [track],
      ...(stops.length === 0 ? {} : { stops }),
    }],
    places: input.places ? [...places, ...input.places] : places,
    ...(input.openings === undefined ? {} : { openings: input.openings }),
    ...(input.children === undefined ? {} : { children: input.children }),
    ...(input.location === undefined ? {} : { location: input.location }),
  });
}

type DimensionedPlatform = AutoMovieEnvironmentRide.IPlatform & { readonly part?: never };
type SuppliedPlatform = { readonly part: AutoMovieEnvironmentRide.IRidePartSlot };

/** A platform without a part and without dimensions is an unfilled slot, not a deck. */
function isDimensioned(platform: DimensionedPlatform | SuppliedPlatform): platform is DimensionedPlatform {
  return platform.part === undefined &&
    ("width" in platform || "length" in platform || "thickness" in platform);
}

function platformDeck(platform: DimensionedPlatform | SuppliedPlatform): AutoMovieEnvironmentFixture.Source {
  if (!isDimensioned(platform)) return platform.part;
  const { color, roughness, metallic, material } = platform.finish ?? RIDE_PLATFORM.finish;
  return { part: {
    type: "leaf",
    element: {
      shape: {
        type: "box",
        width: platform.width,
        height: platform.thickness,
        depth: platform.length,
      },
      ...(material === undefined ? {} : typeof material === "string" ? { material } : { substance: material }),
      color,
      ...(metallic === undefined ? {} : { metallic }),
      ...(roughness === undefined ? {} : { roughness }),
      weight: { type: "drawing" },
    },
    // Geometry reads these places from the deck's own bounds, so they follow its size.
    ports: {
      base: {
        accepts: "base",
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        project: { type: "bounds", align: { y: "min" } },
      },
      // The edge faces the way, so its +Z points into the deck.
      edge: {
        accepts: "base",
        frame: { xyz: [0, 0, 0], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] },
        project: { type: "bounds", align: { x: "min", y: "max" } },
      },
    },
    sites: {
      top: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        project: { type: "bounds", align: { y: "max" } },
        surface: {
          type: "rectangle",
          width: platform.width,
          depth: platform.length,
        },
      },
    },
  } };
}
