import type { AutoMovieArchetypeCamel } from "../../../../templates/animals/AutoMovieArchetypeCamel";
import { CAMEL_CONSTRUCTION } from "./CAMEL_CONSTRUCTION";

/** The dromedary's one hump, estimated as `CAMEL_CONSTRUCTION`. */
export const CAMEL_HUMPS: readonly AutoMovieArchetypeCamel.IHump[] = [
  {
    radius: CAMEL_CONSTRUCTION.humpRadius,
    behind: CAMEL_CONSTRUCTION.humpBehind,
  },
];
