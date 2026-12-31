import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { QUADRUPED_KINDS } from "../quadruped-anatomy/QUADRUPED_KINDS";
import { AutoMovieArchetypeCat } from "../../../../templates/animals/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "../../../../templates/animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeOx } from "../../../../templates/animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypeDonkey } from "../../../../templates/animals/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "../../../../templates/animals/AutoMovieArchetypeMule";
import type { AutoMovieArchetypeQuadruped } from "../../../../templates/animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeHorse } from "../support/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../support/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../../../../templates/animals/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../../../templates/animals/AutoMovieArchetypeDeer";
import { unregisteredAnimalPart } from "./unregisteredAnimalPart";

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
      return AutoMovieArchetypeDonkey.part(params);
    case "mule":
      return AutoMovieArchetypeMule.part(params);
    case "dog":
      return AutoMovieArchetypeDog.part(params);
    case "cat":
      return AutoMovieArchetypeCat.part(params);
    case "ox":
      return AutoMovieArchetypeOx.part(params);
    case "camel":
      return AutoMovieArchetypeCamel.part(params);
    case "deer":
      return AutoMovieArchetypeDeer.part(params);
  }
  return unregisteredAnimalPart("quadruped", "kind", kind, QUADRUPED_KINDS);
}
