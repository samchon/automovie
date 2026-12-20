import { AutoMovieArchetypeOx } from "../../../models/animals/domestic/AutoMovieArchetypeOx";
import type { AutoMovieArchetypeQuadruped } from "../../../models/animals/domestic/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeCamel } from "../../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { EQUID_INPUTS } from "./EQUID_INPUTS";

const location = { file: "src/executable/cases/internal/QUADRUPED_INPUTS.ts", line: 9, column: 33 };

/** One independent specimen per selector, shared by the direct family tests. */
export const QUADRUPED_INPUTS = {
  horse: { kind: "horse", ...EQUID_INPUTS.horse },
  pony: { kind: "pony", ...EQUID_INPUTS.pony },
  donkey: { kind: "donkey", ...EQUID_INPUTS.donkey },
  mule: { kind: "mule", ...EQUID_INPUTS.mule },
  dog: { kind: "dog", location, mass: 23 },
  cat: { kind: "cat", location },
  ox: { kind: "ox", location, ...AutoMovieArchetypeOx.REFERENCE },
  camel: { kind: "camel", location, ...AutoMovieArchetypeCamel.REFERENCE, mass: 450 },
  deer: { kind: "deer", location },
} as const satisfies {
  [K in AutoMovieArchetypeQuadruped.Kind]: Extract<AutoMovieArchetypeQuadruped.IParams, { kind: K }>;
};
