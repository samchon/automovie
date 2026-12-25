import type {
  IAutoMovieStagingBound,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

import type { IMeasureBound } from "./IMeasureBound";
import type { IMeasureBounds } from "./IMeasureBounds";
import type { IStatementMeasures } from "./IStatementMeasures";
import { boundNumber } from "./boundNumber";
import { listLeaves } from "./listLeaves";
import { sameValue } from "./sameValue";

/**
 * Read the bounds that a caller asks about, or `null` when they cannot be read.
 *
 * Numbers are taken as they are. The keys of a curve stand at moments, which only the
 * statement knows, so a curve is read where the statement states the same bounds for this
 * measure.
 */
export function questionBounds(
  measures: IStatementMeasures,
  measure: number | string,
  within: IAutoMovieStagingBound,
): IMeasureBounds | null {
  const plain = (
    scalar: IAutoMovieStagingScalar | undefined,
  ): scalar is number | undefined => scalar === undefined ||
    typeof scalar === "number";
  const bound = (value: number | undefined): IMeasureBound | null => (value === undefined
    ? null
    : boundNumber(value));
  const { least, most } = within;
  if (plain(least) && plain(most))
    return { least: bound(least), most: bound(most) };
  if (measures.aim && measure === 0 && sameValue(measures.aim.stated, within))
    return measures.aim;
  for (const leaf of measures.predicate ? listLeaves(measures.predicate) : [])
    if (
      leaf.type === "within" &&
      leaf.measure === measure &&
      sameValue(leaf.stated, within)
    )
      return leaf.bounds;
  return null;
}
