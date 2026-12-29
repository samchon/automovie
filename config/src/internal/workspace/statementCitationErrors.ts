import type { API } from "typescript/sync";

import { testCitationErrors } from "./testCitationErrors.ts";

/** Check file and file#case citations in satisfied declaration clauses. Missing work can be named in a false clause. */
export function statementCitationErrors(
  api: API,
  statement: string,
  readTest: (file: string) => string | undefined,
): string[] {
  const citations: [string, string | undefined][] = [];
  for (const clause of statement.split(/^## @evidence /gmu)) {
    if (!/^- satisfied: true\s*$/mu.test(clause)) continue;
    for (const match of clause.matchAll(/(?:^|[\s(\x60])((?:packages\/[\w-]+\/)?src\/[\w/.-]+\.test\.tsx?)(?:#([^\x60\r\n]+))?/gmu)) {
      citations.push([match[1]!, match[2]]);
    }
  }
  return testCitationErrors(api, citations, readTest);
}
