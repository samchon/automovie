import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import type { IMeasureOpen } from "./IMeasureOpen";
import { nameStatement } from "./nameStatement";

/** The answer of a measure of a relation where it does not hold, or `null` where it does. */
export function missingRelation(
  { interval, statement }: IAutoMovieStagedRelation,
  second: number,
  side: AutoMovieCompilerSide,
): IMeasureOpen | null {
  return holdsAt(interval, second, side)
    ? null
    : {
        type: "open",
        missing: `relation ${nameStatement(statement)}`,
        halve: false,
      };
}
