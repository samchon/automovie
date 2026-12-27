/**
 * The JSDoc of the declaration that starts at an offset of a source.
 *
 * @returns Its text before the first tag, and what its `seed` parameter decides,
 *   or `null` where it documents none.
 */
export function readSourceComment(
  text: string,
  start: number,
): { readonly description: string; readonly seed: string | null } {
  const before: string = text
    .slice(0, start)
    .replace(/\bexport\s+(const\s+)?$/, "")
    .trimEnd();
  if (!before.endsWith("*/")) return { description: "", seed: null };
  const lines: string[] = before
    .slice(before.lastIndexOf("/**") + 3, -2)
    .split("\n")
    .map((line) => line.trim().replace(/^\*\s?/, "").trim());
  const tag: number = lines.findIndex((line) => line.startsWith("@"));
  const flat = (part: readonly string[]): string =>
    part.join(" ").replace(/\s+/g, " ").trim();
  const seed: string | undefined = (tag < 0 ? [] : lines.slice(tag))
    .join(" ")
    .split(/(?=@[a-z]+ )/)
    .find((entry) => entry.startsWith("@param seed "));
  return {
    description: flat(tag < 0 ? lines : lines.slice(0, tag)),
    seed: seed === undefined ? null : flat([seed.slice("@param seed ".length)]),
  };
}
