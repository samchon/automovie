import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { StorageMeasure } from "./StorageMeasure";

export function storageRatio(part: StorageMeasure, whole: StorageMeasure): StorageMeasure {
  return AutoMovieArchetypeMeasure.ratio(part, whole);
}
