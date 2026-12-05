import type { Data } from "./Data";
import type { IField } from "./IField";

/**
 * Compares two captured inputs field by field, in order.
 */
export function same(first: Data, second: Data): boolean {
  if (Object.is(first, second)) return true;
  return (
    first !== null &&
    typeof first === "object" &&
    second !== null &&
    typeof second === "object" &&
    first.prototype === second.prototype &&
    first.fields.length === second.fields.length &&
    first.fields.every((field: IField, index: number): boolean => {
      const other: IField = second.fields[index]!;
      return (
        field.name === other.name &&
        field.enumerable === other.enumerable &&
        same(field.value, other.value)
      );
    })
  );
}
