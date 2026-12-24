/** Reads an optional glTF `name`, whose empty spelling names nothing. */
export function optionalName(value: unknown, path: string): string | null {
  if (value === undefined) return null;
  if (typeof value !== "string")
    throw new Error(`${path}.name must be a string.`);
  return value.length === 0 ? null : value;
}
