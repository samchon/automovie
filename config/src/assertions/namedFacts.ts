/**
 * Read named facts in order up to the first false one, so that a failed
 * comparison shows its name. The facts behind it are not read.
 */
export function namedFacts(
  entries: ReadonlyArray<readonly [string, () => boolean]>,
): Record<string, boolean> {
  const output: Record<string, boolean> = {};
  for (const [name, evaluate] of entries) {
    output[name] = evaluate();
    if (output[name] === false) break;
  }
  return output;
}
