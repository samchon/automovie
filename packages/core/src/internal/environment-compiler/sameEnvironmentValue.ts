import type { IAutoMovieModel } from "@automovie/interface";

import { isEnvironmentRecord } from "./isEnvironmentRecord";
import { readSuppliedEnvironmentModel } from "./readSuppliedEnvironmentModel";

/**
 * Whether two declared values are equal: numbers as `Object.is` tells them
 * apart, lists item by item, and plain records by the keys that hold a value.
 * A supplied model, and anything that is no plain record or list, is equal only
 * to itself.
 */
export function sameEnvironmentValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (
    typeof left !== "object" ||
    typeof right !== "object" ||
    left === null ||
    right === null
  )
    return false;
  if (Array.isArray(left) || Array.isArray(right))
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((item: unknown, at: number): boolean =>
        sameEnvironmentValue(item, right[at]),
      )
    );
  if (!isEnvironmentRecord(left) || !isEnvironmentRecord(right)) return false;
  const supplied: IAutoMovieModel | undefined =
    readSuppliedEnvironmentModel(left);
  const other: IAutoMovieModel | undefined = readSuppliedEnvironmentModel(right);
  if (supplied !== undefined || other !== undefined) return supplied === other;
  const keys: string[] = Object.keys(left).filter(
    (key: string): boolean => left[key] !== undefined,
  );
  return (
    keys.length ===
      Object.keys(right).filter((key: string): boolean => right[key] !== undefined)
        .length &&
    keys.every((key: string): boolean => sameEnvironmentValue(left[key], right[key]))
  );
}
