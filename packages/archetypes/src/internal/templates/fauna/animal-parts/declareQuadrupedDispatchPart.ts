import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeCamel } from "../../../../templates/animals/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeCat } from "../../../../templates/animals/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDeer } from "../../../../templates/animals/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeDog } from "../../../../templates/animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "../../../../templates/animals/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeHorse } from "../../../../templates/animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../../../../templates/animals/AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "../../../../templates/animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypePony } from "../../../../templates/animals/AutoMovieArchetypePony";
import type { AutoMovieArchetypeQuadruped } from "../../../../templates/animals/AutoMovieArchetypeQuadruped";
import { QUADRUPED_KINDS } from "../quadruped-anatomy/QUADRUPED_KINDS";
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
