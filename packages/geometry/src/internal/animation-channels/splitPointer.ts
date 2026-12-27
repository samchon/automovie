import { formatPointer } from "./formatPointer";

/** Read the keys of a JSON pointer, or `null` where it is not written as `formatPointer` writes it. */
export function splitPointer(pointer: string): readonly string[] | null {
  const keys: readonly string[] = pointer.split("/").slice(1).map((token) =>
    token.replaceAll("~1", "/").replaceAll("~0", "~"),
  );
  return keys.length && keys.every((key) => key.length > 0) && formatPointer(keys) === pointer
    ? keys
    : null;
}
