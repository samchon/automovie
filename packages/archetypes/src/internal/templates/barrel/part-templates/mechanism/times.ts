import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { PartMeasure } from "./PartMeasure";

export function times(share: PartMeasure, measure: PartMeasure): PartMeasure { return AutoMovieArchetypeMeasure.product<string>([share, measure]); }
