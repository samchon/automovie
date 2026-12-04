import "../../../generation/AutoMovieHumanF1Placing";

import type { ISites } from "./ISites";
import { evaluate } from "./evaluate";
import { F1 } from "./F1";

export const REFERENCE: ISites = evaluate(F1);
