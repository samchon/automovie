/** The value at a place of a declaration, `undefined` where it has none. */
export function valueAt(declared: unknown, path: readonly (string | number)[]): unknown {
  return path.reduce((value: unknown, segment) => (typeof value === "object" && value !== null ? (value as Readonly<Record<string, unknown>>)[segment] : undefined), declared);
}
