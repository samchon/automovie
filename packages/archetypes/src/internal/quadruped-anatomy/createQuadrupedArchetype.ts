import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createHorseArchetype } from "../equine-animation-data/createHorseArchetype";
import { createCamel } from "./createCamel";
import { createCatArchetype } from "./createCatArchetype";
import { createDeerArchetype } from "./createDeerArchetype";
import { createDogArchetype } from "./createDogArchetype";
import { createDonkeyArchetype } from "./createDonkeyArchetype";
import { createMuleArchetype } from "./createMuleArchetype";
import { createOxArchetype } from "./createOxArchetype";
import { createPonyArchetype } from "./createPonyArchetype";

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
  switch (params.kind) {
    case "horse":
      return createHorseArchetype(params, seed);
    case "pony":
      return createPonyArchetype(params, seed);
    case "donkey":
      return createDonkeyArchetype(params, seed);
    case "mule":
      return createMuleArchetype(params, seed);
    case "dog":
      return createDogArchetype(params, seed);
    case "cat":
      return createCatArchetype(params, seed);
    case "ox":
      return createOxArchetype(params, seed);
    case "camel":
      return createCamel(params, seed);
    case "deer":
      return createDeerArchetype(params, seed);
  }
}
