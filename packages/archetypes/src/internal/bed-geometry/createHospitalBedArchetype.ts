import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { hospital } from "./BedConstruction";

import { AutoMovieArchetypeHospitalBed } from "../../furniture/AutoMovieArchetypeHospitalBed";

export function createHospitalBedArchetype(
  params: AutoMovieArchetypeHospitalBed.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHospitalBed.Affordance,
  AutoMovieArchetypeHospitalBed.Dimension
> {
  return hospital(params, seed);
}
