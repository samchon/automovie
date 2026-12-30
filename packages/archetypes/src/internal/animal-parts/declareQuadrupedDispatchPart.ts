import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { QUADRUPED_KINDS } from "../quadruped-anatomy/QUADRUPED_KINDS";
import { AutoMovieArchetypeCat } from "../../models/animals/domestic/AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { AutoMovieArchetypeDonkey } from "../../models/animals/domestic/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "../../models/animals/domestic/AutoMovieArchetypeMule";
import type { AutoMovieArchetypeQuadruped } from "../../models/animals/domestic/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../../models/animals/equid/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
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
