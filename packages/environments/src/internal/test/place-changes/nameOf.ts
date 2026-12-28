/** The name by which a list of a declaration tells its member from the others, if it has one. */
export function nameOf(member: unknown): string | undefined {
  if (typeof member !== "object" || member === null) return undefined;
  const { id, name, key } = member as Readonly<Record<string, unknown>>;
  return [id, name, key].find((one): one is string => typeof one === "string");
}
