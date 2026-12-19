import type { IModelValueHeld } from "./IModelValueHeld";
import { isModelRecord } from "./isModelRecord";

/**
 * Whether two declared values are equal: numbers as `Object.is` tells them
 * apart, lists item by item, and plain records by the keys that hold a value,
 * whatever order they list them in. Anything that is no plain record or list is
 * equal only to itself.
 *
 * @param held Reads a record compared by what it holds: two such records are
 *   equal when they hold one object, and never equal a record compared by its
 *   fields.
 */
export function sameModelValue(
  left: unknown,
  right: unknown,
  held?: IModelValueHeld.Reader,
): boolean {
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
        sameModelValue(item, right[at], held),
      )
    );
  if (!isModelRecord(left) || !isModelRecord(right)) return false;
  const mine: IModelValueHeld | undefined = held?.(left);
  const other: IModelValueHeld | undefined = held?.(right);
  if (mine !== undefined || other !== undefined) return mine?.self === other?.self;
  const keys: string[] = Object.keys(left).filter(
    (key: string): boolean => left[key] !== undefined,
  );
  return (
    keys.length ===
      Object.keys(right).filter((key: string): boolean => right[key] !== undefined)
        .length &&
    keys.every((key: string): boolean =>
      sameModelValue(left[key], right[key], held),
    )
  );
}
