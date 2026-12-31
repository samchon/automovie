import { parseAst } from "vitest/node";

import type { ISyntaxNode } from "./ISyntaxNode";
import { programReplacesModules } from "./programReplacesModules.ts";

/**
 * Whether a test file may replace modules, which only Vitest's own loader does.
 *
 * It follows `vi` under each name the file imports it by. A member that is not
 * known to leave modules alone counts, and so does any other use of the object,
 * because the file then hides which member it calls.
 *
 * @param code The file as JavaScript.
 */
export function replacesModules(code: string): boolean {
  return programReplacesModules(parseAst(code) as unknown as ISyntaxNode);
}
