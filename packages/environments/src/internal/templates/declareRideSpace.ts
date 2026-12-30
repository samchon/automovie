import type { IAutoMoviePartSpace } from "@automovie/interface";

import { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import type { AutoMovieEnvironmentRide } from "../../templates/ride/AutoMovieEnvironmentRide";
import { RIDE_PLATFORM } from "./RIDE_PLATFORM";
import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";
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

function platformDeck(
  platform: (AutoMovieEnvironmentRide.IPlatform & { readonly part?: never })
    | { readonly part: AutoMovieEnvironmentRide.IRidePartSlot },
): AutoMovieEnvironmentFixture.Source {
  const supplied: AutoMovieEnvironmentRide.IRidePartSlot | undefined = platform.part;
  if (supplied !== undefined) return supplied;
  // A missing part without authored dimensions is still an unfilled slot.
  if (!("width" in platform || "length" in platform || "thickness" in platform))
    return platform.part;
  const { color, roughness, metallic, material } = platform.finish ?? RIDE_PLATFORM.finish;
  const top = { operator: "/", left: platform.thickness, right: 2 } as const;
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
    ports: {
      base: spacePort(0, { operator: "/", left: platform.thickness, right: -2 }, 0, "base"),
      edge: spacePort({ operator: "/", left: platform.width, right: -2 }, top, 0, "base", SPACE_QUATERNIONS.Y_POS_90),
    },
    sites: {
      top: {
        frame: spaceFrame(0, top, 0),
        surface: {
          type: "rectangle",
          width: platform.width,
          depth: platform.length,
        },
      },
    },
  } };
}
