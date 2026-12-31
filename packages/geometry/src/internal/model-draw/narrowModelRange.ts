import type { IModelMeasure } from "./IModelMeasure";
import type { IModelRange } from "./IModelRange";
import { closeModelRange } from "./closeModelRange";

/** The part of a range that a narrower one leaves, with the source of the first. */
export function narrowModelRange(range: IModelRange, narrow: IModelRange): IModelRange {
  const { band: own } = range;
  const { band: other } = narrow;
  const low: IModelMeasure = other.minimum > own.minimum
    ? { value: other.minimum, error: narrow.minimumError }
    : { value: own.minimum, error: range.minimumError };
  const high: IModelMeasure = other.maximum < own.maximum
    ? { value: other.maximum, error: narrow.maximumError }
    : { value: own.maximum, error: range.maximumError };
  return {
    band: {
      ...own,
      ...closeModelRange(low, high, !!own.whole || !!other.whole),
      ...(other.whole && { whole: true }),
    },
    minimumError: low.error ?? 0,
    maximumError: high.error ?? 0,
  };
}
