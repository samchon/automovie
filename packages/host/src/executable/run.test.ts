import assert from "node:assert/strict";
import { test } from "vitest";

import { executeHostArguments } from "../internal/command/executeHostArguments";
import type { runHostCommand } from "../internal/command/runHostCommand";

test("forwards each argument vector exactly once, even after a refusal", async (): Promise<void> => {
  const first: readonly string[] = Object.freeze([
    "node", "automovie", "check", "--preflight", "--subject", "two words",
  ]);
  const second: readonly string[] = Object.freeze([
    "node", "automovie", "render", "--passes", "depth,normal",
  ]);
  const third: readonly string[] = Object.freeze([
    "node", "automovie", "export", "--module", "shot 1.ts", "--preview",
  ]);
  const calls: Parameters<typeof runHostCommand>[] = [];
  async function dispatch(...args: Parameters<typeof runHostCommand>): Promise<number> {
    calls.push(args);
    return calls.length === 1 ? 1 : 0;
  }
  assert.equal(await executeHostArguments(first, "film", "bin", dispatch), 1);
  assert.equal(await executeHostArguments(second, "other", "bin", dispatch), 0);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0]!.slice(0, 3), [
    { command: "doctor", args: ["--subject", "two words"] },
    "film",
    "bin",
  ]);
  assert.deepEqual(calls[1]!.slice(0, 3), [
    { command: "render", args: ["--passes", "depth,normal"] },
    "other",
    "bin",
  ]);
  assert.equal(await executeHostArguments(third, "stage", "cli", dispatch), 0);
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[2]!.slice(0, 3), [
    { command: "export", args: ["--module", "shot 1.ts", "--preview"] },
    "stage",
    "cli",
  ]);
});
