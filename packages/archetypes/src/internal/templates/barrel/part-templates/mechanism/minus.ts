import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { PartMeasure } from "./PartMeasure";

export function minus(whole: PartMeasure, ...parts: readonly PartMeasure[]): PartMeasure { return parts.reduce<PartMeasure>((left, right) => AutoMovieArchetypeMeasure.difference<string>(left, right), whole); }
