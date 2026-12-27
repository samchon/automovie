/** Write keys as a JSON pointer: `~` as `~0`, then `/` as `~1` (RFC 6901). */
export function formatPointer(keys: readonly string[]): string {
  return keys.map((key) => `/${key.replaceAll("~", "~0").replaceAll("/", "~1")}`).join(
    "",
  );
}
