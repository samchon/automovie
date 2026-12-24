import assert from "node:assert/strict";

import type { ITrialReader } from "./ITrialReader";

/** What the report answers to a statement, one row for each time it counts. */
export function answersOf(reader: ITrialReader, statement: string): readonly string[] {
  const answers = reader.compiled.report.statements
    .filter(({ statement: address }) => address.path.at(-1) === statement)
    .flatMap((row) => row.answers.map(({ outcome }) => outcome.type));
  assert.ok(answers.length > 0, `${statement} has an answer`);
  return answers;
}
