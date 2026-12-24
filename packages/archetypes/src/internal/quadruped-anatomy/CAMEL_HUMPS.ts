import type { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { CAMEL_CONSTRUCTION } from "./CAMEL_CONSTRUCTION";

/** The dromedary's one hump, authored as `CAMEL_CONSTRUCTION`. */
export const CAMEL_HUMPS: readonly AutoMovieArchetypeCamel.IHump[] = [
  {
    radius: CAMEL_CONSTRUCTION.humpRadius,
    behind: CAMEL_CONSTRUCTION.humpBehind,
  },
];
