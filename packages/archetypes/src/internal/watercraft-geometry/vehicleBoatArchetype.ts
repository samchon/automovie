import type { IAutoMovieVehicleHull } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { readHullOar } from "./readHullOar";

/** The boat's waterline, and a rowboat's one rower with their two oars. */
export function vehicleBoatArchetype(
  boat: AutoMovieArchetype<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
): IAutoMovieVehicleHull<AutoMovieArchetypeBoat.Affordance> {
  const { length, beam, bladeLength } = boat.dimensions;
  const half: number = 0.5 * length!;
  const side: number = 0.5 * beam!;
  const aft: number = -half;
  const starboard: number = -side;
  return {
    type: "hull",
    samples: [
      { x: 0, y: 0, z: half },
      { x: 0, y: 0, z: aft },
      { x: side, y: 0, z: 0 },
      { x: starboard, y: 0, z: 0 },
    ],
    // Only a rowboat has a blade to measure.
    ...(bladeLength === undefined
      ? {}
      : {
          rowers: [
            {
              oars: (["left", "right"] as const).map((name) =>
                readHullOar<AutoMovieArchetypeBoat.Affordance>(boat, {
                  sweep: `${name}Oarlock`,
                  dip: `${name}Oar`,
                  handle: `${name}Handle`,
                  tip: `${name}BladeTip`,
                  blade: bladeLength,
                }),
              ),
            },
          ],
        }),
  };
}
