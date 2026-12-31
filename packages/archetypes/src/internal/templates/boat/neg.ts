import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { E } from "./E";

export const neg = (a: E): E => AutoMovieArchetypeMeasure.product([-1, a]);
