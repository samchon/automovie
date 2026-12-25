/**
 * Read the entries of `packages` in the text of a `pnpm-workspace.yaml`.
 *
 * An entry is a folder or `<folder>/*`. Another glob or an exclusion is refused,
 * so no member is passed over in silence.
 */
export function readMemberPatterns(text: string): string[] {
  const lines: string[] = text.split(/\r?\n/u);
  const start: number = lines.findIndex((line: string): boolean =>
    /^packages:\s*$/u.test(line),
  );
  if (start < 0) throw new Error("pnpm-workspace.yaml lists no packages.");
  const patterns: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\s*(?:#.*)?$/u.test(line)) continue;
    const entry: string | undefined = /^\s*-\s+(["']?)([^"'#\s]+)\1\s*(?:#.*)?$/u.exec(
      line,
    )?.[2];
    if (entry === undefined) break;
    if (/[*?!{[]/u.test(entry.replace(/\/\*$/u, "")))
      throw new Error(`The workspace entry ${entry} is neither a folder nor <folder>/*.`);
    patterns.push(entry);
  }
  if (patterns.length === 0)
    throw new Error("pnpm-workspace.yaml lists no packages.");
  return patterns;
}
