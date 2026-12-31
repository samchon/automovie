import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { StorageMeasure } from "./StorageMeasure";

export function storageMinus(whole: StorageMeasure, ...parts: readonly StorageMeasure[]): StorageMeasure {
  return parts.reduce<StorageMeasure>(
    (left, right) => AutoMovieArchetypeMeasure.difference(left, right),
    whole,
  );
}
