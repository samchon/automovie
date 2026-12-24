/**
 * Finds the first member name that one JSON object holds twice, of which
 * `JSON.parse` keeps the last alone.
 *
 * The scan runs only over text `JSON.parse` has already accepted, so it needs
 * no syntax checks: one pass keeps a stack of open containers, with a name set
 * for each object, and treats the string after `{` or after `,` inside an
 * object as a member name. A name containing an escape is decoded through
 * `JSON.parse`, so an escaped spelling collides with its plain spelling. The
 * stack replaces recursion, so nesting depth never becomes call-stack depth.
 *
 * @returns The name, or `null` when every object names each member once.
 */
export function findRepeatedJsonMember(text: string): string | null {
  const scopes: Array<Set<string> | null> = [];
  let expectName: boolean = false;
  let cursor: number = 0;
  while (cursor < text.length) {
    const code: number = text.charCodeAt(cursor);
    if (code === 0x22) {
      const start: number = cursor;
      let escaped: boolean = false;
      ++cursor;
      while (text.charCodeAt(cursor) !== 0x22) {
        if (text.charCodeAt(cursor) === 0x5c) {
          escaped = true;
          ++cursor;
        }
        ++cursor;
      }
      ++cursor;
      if (expectName) {
        const name: string = escaped
          ? (JSON.parse(text.slice(start, cursor)) as string)
          : text.slice(start + 1, cursor - 1);
        const names: Set<string> = scopes[scopes.length - 1]!;
        if (names.has(name)) return name;
        names.add(name);
        expectName = false;
      }
      continue;
    }
    if (code === 0x7b) {
      scopes.push(new Set<string>());
      expectName = true;
    } else if (code === 0x5b) scopes.push(null);
    else if (code === 0x7d || code === 0x5d) {
      scopes.pop();
      expectName = false;
    } else if (code === 0x2c) expectName = scopes[scopes.length - 1] !== null;
    ++cursor;
  }
  return null;
}
