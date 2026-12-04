import type { IAutoMovieVehicleHull } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import * as BoatOars from "./BoatOars";

import * as BoatRecipe from "./BoatRecipe";

import { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";

/**
 * The boat's hull and oars as a vehicle law reads them
 * (`AutoMovieMotionVehicle.drive` over the boat's entity, floated on a surface
 * such as `AutoMovieArchetypeSea.surface`).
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
  const g: BoatOars.IGeometry = BoatOars.geometry(d);
  return {
    ...hull,
    oars: {
      sweep: ["leftOarlock", "rightOarlock"],
      lift: ["leftOar", "rightOar"],
      stroke: BoatRecipe.STROKE,
      catch: BoatOars.ARC.catch,
      finish: BoatOars.ARC.finish,
      touch: g.touch,
      clear: g.clear,
      slip: { ...AutoMovieArchetypeBoat.SLIP },
      rhythm: {
        slope: BoatRecipe.RHYTHM.slope,
        intercept: BoatRecipe.RHYTHM.intercept,
        minimum: BoatRecipe.RATES[0],
        maximum: BoatRecipe.RATES[1],
      },
    },
  };
}
