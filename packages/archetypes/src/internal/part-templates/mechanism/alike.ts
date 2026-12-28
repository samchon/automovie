/** The names of a table, each given to itself, by which a thing publishes all that a part of it does. */
export function alike(table: object = {}): Readonly<Record<string, string>> {
  return Object.fromEntries(Object.keys(table).map((name) => [name, name]));
}
