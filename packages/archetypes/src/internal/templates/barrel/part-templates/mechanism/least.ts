import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { PartMeasure } from "./PartMeasure";

export function least(left: PartMeasure, right: PartMeasure): PartMeasure { return AutoMovieArchetypeMeasure.least<string>([left, right]); }
