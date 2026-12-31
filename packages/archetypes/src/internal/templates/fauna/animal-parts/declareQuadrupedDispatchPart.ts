import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MULE_RECIPE_MEASURES } from "../quadruped-anatomy/MULE_RECIPE_MEASURES";
import { QUADRUPED_KINDS } from "../quadruped-anatomy/QUADRUPED_KINDS";
import type { AutoMovieArchetypeQuadruped } from "../../../../templates/animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeHorse } from "../support/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../support/AutoMovieArchetypePony";
import { declareCamelPart } from "./declareCamelPart";
import { declareCatPart } from "./declareCatPart";
import { declareDeerPart } from "./declareDeerPart";
import { declareDogPart } from "./declareDogPart";
import { declareEquidPart } from "./declareEquidPart";
import { declareOxPart } from "./declareOxPart";
import { unregisteredAnimalPart } from "./unregisteredAnimalPart";

const DONKEY_REFERENCE = { withersHeight: 1.1262, girth: 1.212, mass: 151.4 } as const;
const MULE_REFERENCE = MULE_RECIPE_MEASURES.female;

/** A four-legged animal of the kind its author names, by that kind's own declaration. */
export function declareQuadrupedDispatchPart(
  params: AutoMovieArchetypeQuadruped.IPartParams,
): IAutoMoviePartAssembly {
  const { kind } = params;
  switch (params.kind) {
    case "horse":
      return AutoMovieArchetypeHorse.part(params);
    case "pony":
      return AutoMovieArchetypePony.part(params);
    case "donkey":
      return declareEquidPart({ ...params, earLength: params.earLength ?? 0.28 }, DONKEY_REFERENCE);
    case "mule":
      return declareEquidPart({ ...params, earLength: params.earLength ?? 0.24 }, MULE_REFERENCE);
    case "dog":
      return declareDogPart(params);
    case "cat":
      return declareCatPart(params);
    case "ox":
      return declareOxPart(params);
    case "camel":
      return declareCamelPart(params);
    case "deer":
      return declareDeerPart(params);
  }
  return unregisteredAnimalPart("quadruped", "kind", kind, QUADRUPED_KINDS);
}
