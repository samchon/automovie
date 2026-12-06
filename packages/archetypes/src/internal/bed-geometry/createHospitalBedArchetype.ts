import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { hospitalBedConstruction } from "./hospitalBedConstruction";

import type { AutoMovieArchetypeHospitalBed } from "../../furniture/AutoMovieArchetypeHospitalBed";

/** Build a hospital bed with four casters, a litter, a mattress and fixed rails. */
export function createHospitalBedArchetype(
  params: AutoMovieArchetypeHospitalBed.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHospitalBed.Affordance,
  AutoMovieArchetypeHospitalBed.Dimension
> {
  return hospitalBedConstruction(params, seed);
}
