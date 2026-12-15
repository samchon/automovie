import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { runHostCommand } from "../internal/command/runHostCommand";
import { run } from "./run";

vi.mock("../internal/command/runHostCommand", () => ({
  runHostCommand: vi.fn(),
}));

test("forwards each argument vector exactly once, even after a refusal", async (): Promise<void> => {
  const first: readonly string[] = Object.freeze([
    "node", "automovie", "check", "--preflight", "--subject", "two words",
  ]);
  const second: readonly string[] = Object.freeze([
    "node", "automovie", "render", "--passes", "depth,normal",
  ]);
  vi.mocked(runHostCommand).mockResolvedValueOnce(1).mockResolvedValueOnce(0);
  assert.equal(await run(first, "film", "bin"), 1);
  assert.equal(await run(second, "other", "bin"), 0);
  assert.equal(vi.mocked(runHostCommand).mock.calls.length, 2);
  assert.deepEqual(vi.mocked(runHostCommand).mock.calls[0]!.slice(0, 3), [
    { command: "doctor", args: ["--subject", "two words"] },
    "film",
    "bin",
  ]);
  assert.deepEqual(vi.mocked(runHostCommand).mock.calls[1]!.slice(0, 3), [
    { command: "render", args: ["--passes", "depth,normal"] },
    "other",
    "bin",
  ]);
});
