import type { Data } from "./Data";
import { UNSUPPORTED } from "./UNSUPPORTED";
import type { IField } from "./IField";

/**
 * Only detached, ordered values serve as an input receipt.
 */
export function capture(
  value: unknown,
  active: Set<object>,
): Data | typeof UNSUPPORTED {
  if (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  )
    return value;
  if (typeof value !== "object" || active.has(value)) return UNSUPPORTED;
  const prototype: object | null = Object.getPrototypeOf(value);
  if (
    prototype !== Object.prototype &&
    prototype !== Array.prototype &&
    prototype !== null
  )
    return UNSUPPORTED;
  active.add(value);
  const fields: IField[] = [];
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") return UNSUPPORTED;
    const field: PropertyDescriptor = Object.getOwnPropertyDescriptor(
      value,
      key,
    )!;
    if (!("value" in field)) return UNSUPPORTED;
    const copied: Data | typeof UNSUPPORTED = capture(field.value, active);
    if (copied === UNSUPPORTED) return UNSUPPORTED;
    fields.push({ name: key, enumerable: field.enumerable === true, value: copied });
  }
  active.delete(value);
  return { prototype, fields };
}
