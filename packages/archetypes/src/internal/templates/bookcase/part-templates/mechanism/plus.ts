import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { PartMeasure } from "./PartMeasure";

export function plus(...terms: readonly PartMeasure[]): PartMeasure { if (terms.length === 0) return 0; let total: PartMeasure = terms[0]!; for (const term of terms.slice(1)) total = AutoMovieArchetypeMeasure.sum<string>([total, term]); return total; }
