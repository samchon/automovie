import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { hospital } from "./BedConstruction";

import { AutoMovieArchetypeHospitalBed } from "../../furniture/AutoMovieArchetypeHospitalBed";

/** Build a hospital bed with four casters, a litter, a mattress and fixed rails. */
export function createHospitalBedArchetype(
  params: AutoMovieArchetypeHospitalBed.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHospitalBed.Affordance,
  AutoMovieArchetypeHospitalBed.Dimension
> {
  return hospital(params, seed);
}
