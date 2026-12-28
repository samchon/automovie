import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

test("a kept result answers its check in the same form and with the same inputs only", () => {
  const current = { format: 2, signature: "inputs" };
  const text = { operation: "measurement", stale: "The inputs changed." };
  const judge = (
    receipt: AutoMovieCompilerCheckJudging.IReceiptIdentity | null,
  ): AutoMovieCompilerCheckJudging.IVerdict | null =>
    AutoMovieCompilerCheckJudging.receipt({ receipt, current, text });
  assert.deepEqual(judge(null), { state: "not-run", message: "Run this measurement with check --run." });
  assert.deepEqual(judge({ ...current, format: 1 }), {
    state: "stale",
    message: "The measurement receipt format changed. Run the measurement again.",
  });
  assert.deepEqual(judge({ ...current, signature: "others" }), { state: "stale", message: "The inputs changed." });
  assert.equal(judge({ ...current }), null);
});
