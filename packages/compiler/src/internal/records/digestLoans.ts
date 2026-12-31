import { AutoMovieGeometryText } from "@automovie/geometry";

import type { IStore } from "./IStore";
import { digestContent } from "./digestContent";

/** Keep the same canonical order for direct loans and a postorder traversal. */
export function digestLoans(distinct: ReadonlySet<string>, trial?: IStore["activeTrial"]): string {
  const release = trial?.reserve(8 * distinct.size);
  try {
    trial?.debit("operations", distinct.size);
    trial?.debit("traversed", 8 * distinct.size);
    const sorted = [...distinct].sort(trial ? (a, b) => {
      trial.debit("operations");
      return AutoMovieGeometryText.compareCodeUnits(a, b);
    } : AutoMovieGeometryText.compareCodeUnits);
    return digestContent(sorted, trial);
  } finally {
    release?.();
  }
}
