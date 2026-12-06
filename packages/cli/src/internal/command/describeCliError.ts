/**
 * Report the error and each distinct cause on separate lines.
 *
 * Stops at a repeated cause or the first non-Error value. Reading or
 * stringifying an unusual thrown value can itself throw.
 */
export function describeCliError(error: unknown): string {
  const lines: string[] = [];
  const seen: Set<unknown> = new Set();
  let current: unknown = error;
  while (current !== undefined && seen.has(current) === false) {
    seen.add(current);
    const message: string =
      current instanceof Error ? current.message : String(current);
    lines.push(lines.length === 0 ? message : `  caused by: ${message}`);
    current = current instanceof Error ? current.cause : undefined;
  }
  return `${lines.join("\n")}\n`;
}
