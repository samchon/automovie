import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { StorageMeasure } from "./StorageMeasure";

export function storageTimes(
  first: StorageMeasure,
  second: StorageMeasure,
  ...rest: readonly StorageMeasure[]
): StorageMeasure {
  return AutoMovieArchetypeMeasure.product([first, second, ...rest]);
}
