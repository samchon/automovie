import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartConstruction } from "./buildCartConstruction";

import { buildCartLimber } from "./buildCartLimber";

import type { AutoMovieArchetypeLimber } from "../../vehicles/AutoMovieArchetypeLimber";

/** Two-wheeled towing limber. */
export function createLimberArchetype(
  params: AutoMovieArchetypeLimber.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLimber.Affordance,
  AutoMovieArchetypeLimber.Dimension
> {
  return buildCartConstruction("limber", params, seed, buildCartLimber);
}
