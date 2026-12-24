import type {
  IAutoMovieEnvironmentRide,
  IAutoMovieEnvironmentStation,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";

/**
 * A tracked ride with one car, as a declaration for the environment compiler.
 *
 * @param input Path, car, rest distance, stops, rails and platforms.
 */
export function declareEnvironmentRide({
  path,
  car,
  boarding,
  rest,
  stops,
  rail,
  platform,
}: AutoMovieArchetypeEnvironmentRide.ITrack): IAutoMovieEnvironmentRide {
  return {
    type: "ride",
    path,
    rail: {
      ...rail,
      segments: 32,
      finish: {
        color: "#696f7d",
        metallic: 0.55,
        roughness: 0.52,
        material: "steel",
      },
    },
    cars: [
      {
        id: CAR,
        model: car,
        boarding,
        rest,
      },
    ],
    stations: Object.entries(stops).map(
      ([id, at]): IAutoMovieEnvironmentStation => ({
        id,
        car: CAR,
        at,
        ...platform,
        gap: 0,
        finish: { color: "#b9b4a9", metallic: 0, roughness: 0.8 },
      }),
    ),
  };
}

/** The name of the ride's only car. */
const CAR: string = "carrier";
