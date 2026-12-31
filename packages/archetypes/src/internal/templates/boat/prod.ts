import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { E } from "./E";

export const prod = (...factors: readonly E[]): E =>
  factors.length === 0 ? 1 : factors.length === 1 ? factors[0]! : AutoMovieArchetypeMeasure.product([factors[0]!, factors[1]!, ...factors.slice(2)]);
