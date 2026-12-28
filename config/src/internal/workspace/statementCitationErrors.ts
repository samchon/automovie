/** Check file and file#case citations in satisfied declaration clauses. Missing work can be named in a false clause. */
export function statementCitationErrors(
  statement: string,
  readTest: (file: string) => string | undefined,
): string[] {
  const errors: string[] = [];
  for (const clause of statement.split(/^## @evidence /gmu)) {
    if (!/^- satisfied: true\s*$/mu.test(clause)) continue;
    for (const match of clause.matchAll(/(?:^|[\s(\x60])((?:packages\/[\w-]+\/)?src\/[\w/.-]+\.test\.tsx?)(?:#([^\x60\r\n]+))?/gmu)) {
      const file = match[1]!;
      const title = match[2];
      const source = file.split("/").includes("..") ? undefined : readTest(file);
      if (source === undefined) errors.push("Missing test file " + file);
      else if (title !== undefined) {
        const cases = source.matchAll(/\b(?:test|it)(?:\.\w+)*\(\s*["'\x60]([^\r\n]+?)["'\x60]\s*,/gu);
        if (!Array.from(cases).some((entry) => entry[1] === title))
          errors.push("Missing case " + file + "#" + title);
      }
    }
  }
  return errors;
}
