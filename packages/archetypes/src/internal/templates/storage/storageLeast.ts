import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { StorageMeasure } from "./StorageMeasure";

export function storageLeast(left: StorageMeasure, right: StorageMeasure): StorageMeasure {
  return AutoMovieArchetypeMeasure.least([left, right]);
}
