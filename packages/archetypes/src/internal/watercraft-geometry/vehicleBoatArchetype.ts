import type { IAutoMovieVehicleHull } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_OARS_ARC } from "./BOAT_OARS_ARC";
import { BOAT_RECIPE_RATES } from "./BOAT_RECIPE_RATES";
import { BOAT_RECIPE_RHYTHM } from "./BOAT_RECIPE_RHYTHM";
import { BOAT_RECIPE_STROKE } from "./BOAT_RECIPE_STROKE";
import { BOAT_SLIP } from "./BOAT_SLIP";
import type { IBoatOarsGeometry } from "./IBoatOarsGeometry";
import { geometryBoatOars } from "./geometryBoatOars";

/**
 * The boat's hull and oars as a vehicle law reads them
 * (`AutoMovieMotionVehicle.drive` over the boat's entity, floated on a surface
 * such as `AutoMovieArchetypeSea.surface`).
 *
 * @param boat The boat.
 * @returns The boat's vehicle sheet: its hull's support points, and a rowboat's
 *   oars.
 */
export function vehicleBoatArchetype(
  boat: AutoMovieArchetype<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>,
): IAutoMovieVehicleHull<AutoMovieArchetypeBoat.Affordance> {
  const d: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>> = boat.dimensions;
  const half: number = d.length! / 2;
  const beam: number = d.beam! / 2;
  const hull: IAutoMovieVehicleHull<AutoMovieArchetypeBoat.Affordance> = {
    type: "hull",
    samples: [
      { x: 0, y: 0, z: half },
      { x: 0, y: 0, z: -half },
      { x: beam, y: 0, z: 0 },
      { x: -beam, y: 0, z: 0 },
    ],
  };
  if (
    boat.affordances.every(
      (site: { id: string }): boolean => site.id !== "leftOarlock",
    )
  )
    return hull;
  const g: IBoatOarsGeometry = geometryBoatOars(d);
  return {
    ...hull,
    oars: {
      sweep: ["leftOarlock", "rightOarlock"],
      lift: ["leftOar", "rightOar"],
      stroke: BOAT_RECIPE_STROKE,
      catch: BOAT_OARS_ARC.catch,
      finish: BOAT_OARS_ARC.finish,
      touch: g.touch,
      clear: g.clear,
      slip: { ...BOAT_SLIP },
      rhythm: {
        slope: BOAT_RECIPE_RHYTHM.slope,
        intercept: BOAT_RECIPE_RHYTHM.intercept,
        minimum: BOAT_RECIPE_RATES[0],
        maximum: BOAT_RECIPE_RATES[1],
      },
    },
  };
}
