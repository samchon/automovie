/**
 * The repeated part a name starts at, or `null` for a name of no such part.
 *
 * A cell of a part of several is named `<part>-<n>` and an entry of a nested
 * model `<part>/<entry>`.
 */
export function wholeModelName(
  parts: Pick<ReadonlySet<string>, "has">,
  name: string,
): string | null {
  const slash: number = name.indexOf("/");
  const part: string = slash < 0 ? name : name.slice(0, slash);
  if (parts.has(part)) return part;
  const cell: string = part.replace(/-\d+$/, "");
  return slash < 0 && parts.has(cell) ? cell : null;
}
