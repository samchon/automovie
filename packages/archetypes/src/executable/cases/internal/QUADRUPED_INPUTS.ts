import { AutoMovieArchetypeOx } from "../../../models/animals/domestic/AutoMovieArchetypeOx";
import type { AutoMovieArchetypeQuadruped } from "../../../models/animals/domestic/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeCamel } from "../../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { EQUID_INPUTS } from "./EQUID_INPUTS";

/** One independent specimen per selector, shared by the direct family tests. */
export const QUADRUPED_INPUTS = {
  horse: { kind: "horse", ...EQUID_INPUTS.horse },
  pony: { kind: "pony", ...EQUID_INPUTS.pony },
  donkey: { kind: "donkey", ...EQUID_INPUTS.donkey },
  mule: { kind: "mule", ...EQUID_INPUTS.mule },
  dog: { kind: "dog", mass: 23 },
  cat: { kind: "cat" },
  ox: { kind: "ox", ...AutoMovieArchetypeOx.REFERENCE },
  camel: { kind: "camel", ...AutoMovieArchetypeCamel.REFERENCE, mass: 450 },
  deer: { kind: "deer" },
} as const satisfies {
  [K in AutoMovieArchetypeQuadruped.Kind]: Extract<AutoMovieArchetypeQuadruped.IParams, { kind: K }>;
};
