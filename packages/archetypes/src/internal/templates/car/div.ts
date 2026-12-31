import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { E } from "./E";

export const div = (a: E, b: E): E => AutoMovieArchetypeMeasure.ratio(a, b);
