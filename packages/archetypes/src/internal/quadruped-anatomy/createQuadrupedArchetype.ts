import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeCamel } from "../../animals/AutoMovieArchetypeCamel";

import { AutoMovieArchetypeCat } from "../../animals/AutoMovieArchetypeCat";

import { AutoMovieArchetypeDeer } from "../../animals/AutoMovieArchetypeDeer";

import { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";

import { AutoMovieArchetypeOx } from "../../animals/AutoMovieArchetypeOx";

import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";

/**
 * A four-legged animal of a kind, with its kind's tack: every kind shares one
 * body of the horse's bone vocabulary (`AutoMovieArchetypeQuadrupedBody`) and
 * one ride (`AutoMovieArchetypeQuadruped.ride`), and differs from the others
 * only by its species' data, its proportions, its gaits and its tack.
 */
export function createQuadrupedArchetype(
  params: AutoMovieArchetypeQuadruped.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeQuadruped.Affordance,
  AutoMovieArchetypeQuadruped.Dimension
> {
  params.kind;
  if (params.kind === "dog")
    return AutoMovieArchetypeDog.create(params, seed);
  if (params.kind === "cat")
    return AutoMovieArchetypeCat.create(params, seed);
  if (params.kind === "ox") return AutoMovieArchetypeOx.create(params, seed);
  if (params.kind === "camel")
    return AutoMovieArchetypeCamel.create(params, seed);
  if (params.kind === "deer")
    return AutoMovieArchetypeDeer.create(params, seed);
  if (params.kind === "horse")
    return AutoMovieArchetypeHorse.create(params, seed);
  return AutoMovieArchetypeQuadruped.PRODUCERS[params.kind](params, seed);
}
