import * as path from "node:path";

import type { EsbuildMessage } from "./EsbuildMessage";

/**
 * Record the sources a failed build names.
 *
 * @returns Whether the build named a source it had not named before.
 */
export function recordBrokenSources(
  errors: readonly EsbuildMessage[],
  root: string,
  broken: Map<string, string[]>,
): boolean {
  const found: Map<string, string[]> = new Map();
  for (const { location, text } of errors) {
    if (location === null) continue;
    const file: string = path.resolve(root, location.file);
    if (broken.has(file)) continue;
    const at: string = `${file}:${location.line}:${location.column + 1}: ${text}\n    ${location.lineText.trim()}`;
    found.set(file, [...(found.get(file) ?? []), at]);
  }
  for (const [file, messages] of found) broken.set(file, messages);
  return found.size !== 0;
}
