import { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { runPhysicsCommand } from "./runPhysicsCommand";
vi.mock("../../physics/AutoMovieHostPhysics", () => ({
  AutoMovieHostPhysics: { run: vi.fn() },
}));
test("refuses missing or extra arguments and a budget that is not a whole number before importing", async () => {
  const root: string = "film";
  for (const args of [
    [],
    ["input.mjs"],
    ["input.mjs", "ball.amphys", "64", "extra"],
  ])
    await assert.rejects(runPhysicsCommand(root, args), {
      message:
        "Usage: automovie physics <input-module.ts> <output.amphys> [maximum-bytes]",
    });
  for (const limit of [
    "",
    "0",
    "-1",
    "abc",
    "1.5",
    "1e6",
    "0x10",
    " 64",
    "064",
    String(2 ** 53),
  ])
    await assert.rejects(
      runPhysicsCommand(root, ["input.mjs", "ball.amphys", limit]),
      {
        message: `Physics maximum-bytes "${limit}" must be a whole number from 1 to ${Number.MAX_SAFE_INTEGER}`,
      },
    );
  assert.equal(vi.mocked(AutoMovieHostPhysics.run).mock.calls.length, 0);
});
