import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { StorageMeasure } from "./StorageMeasure";

export function storagePlus(...terms: readonly StorageMeasure[]): StorageMeasure {
  if (terms.length === 0) return 0;
  if (terms.length === 1) return terms[0]!;
  return AutoMovieArchetypeMeasure.sum([terms[0]!, terms[1]!, ...terms.slice(2)]);
}
