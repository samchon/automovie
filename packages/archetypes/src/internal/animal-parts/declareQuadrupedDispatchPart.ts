import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDonkey } from "../../models/animals/domestic/AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "../../models/animals/domestic/AutoMovieArchetypeMule";
import type { AutoMovieArchetypeQuadruped } from "../../models/animals/domestic/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../../models/animals/equid/AutoMovieArchetypePony";
import { declareCamelPart } from "./declareCamelPart";
import { declareCatPart } from "./declareCatPart";
import { declareDeerPart } from "./declareDeerPart";
import { declareDogPart } from "./declareDogPart";
import { declareOxPart } from "./declareOxPart";

/** A four-legged animal of the kind its author names, by that kind's own declaration. */
export function declareQuadrupedDispatchPart(
  params: AutoMovieArchetypeQuadruped.IPartParams,
): IAutoMoviePartAssembly {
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
}
