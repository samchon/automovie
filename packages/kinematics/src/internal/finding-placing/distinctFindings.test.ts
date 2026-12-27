import assert from "node:assert/strict";
import { test } from "vitest";

import { answerWith } from "./answerWith";
import { distinctFindings } from "./distinctFindings";
import { stagingFinding } from "./stagingFinding";

test("two causes of one rig warning survive repeated admission and a partial result", () => {
  const cause = stagingFinding({
    kind: "range", severity: "warning", segments: ["couplings", 0, "while", 0, "range"],
    value: [-2, -1], reason: "The condition is never met.", expected: "A range meeting [0, 1]", fix: "Move the range.",
  });
  const first = { ...cause, segments: ["bodies", 0, "rig"], causes: [cause] };
  const second = { ...first, causes: [{ ...cause, segments: ["couplings", 0, "while", 1, "range"] }] };
  const measured = { ...first, value: [0, -1] };
  const reversed = { ...measured, value: [-0, -1] };
  const other = { ...first, producer: "another" };
  const error = { ...first, severity: "error" as const };
  const distinct = [first, second, measured, other, reversed, error];
  const all = distinct.flatMap((finding) => [finding, structuredClone(finding)]).concat(distinct);
  const kept = distinctFindings(all);
  assert.deepEqual(kept, distinct);
  for (const [i, entry] of kept.entries()) assert.equal(entry, distinct[i]);
  const partial = answerWith(42, all);
  assert.equal(partial.success, false);
  assert.equal(partial.value, 42);
  assert.deepEqual(partial.errors, [error]);
  assert.deepEqual(partial.warnings, distinct.slice(0, -1));
});
