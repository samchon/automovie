import assert from "node:assert/strict";
import { test } from "vitest";

import { CHECK_COMMAND } from "./CHECK_COMMAND";

test("hands every token after a leading --preflight to the doctor", async (): Promise<void> => {
  await assert.rejects(
    CHECK_COMMAND.run({
      root: "film",
      args: ["--preflight", "--budget-ms", "1", "--budget-ms", "2"],
      executable: "bin",
      signal: new AbortController().signal,
    }),
    { message: "doctor takes at most one --budget-ms." },
  );
});
