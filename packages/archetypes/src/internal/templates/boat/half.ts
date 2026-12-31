import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { E } from "./E";

export const half = (a: E): E => AutoMovieArchetypeMeasure.product([0.5, a]);
