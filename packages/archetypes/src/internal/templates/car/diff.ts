import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { E } from "./E";

export const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
