import { isPlainShape } from "./isPlainShape";

/** Whether a value is a `Set`, also one of another realm. */
export function isSet(value: object): boolean {
  if (isPlainShape(value)) return false;
  try {
    SIZE.call(value);
    return true;
  } catch {
    return false;
  }
}

const SIZE: () => number = Object.getOwnPropertyDescriptor(
  Set.prototype,
  "size",
)!.get!;
