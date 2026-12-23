import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readCliArguments } from "./readCliArguments";

describe("readCliArguments", () => {
  test("reads a help flag alone or alone after a launcher command", () => {
    for (const args of [[], ["-h"], ["--help"], ["create", "-h"], ["add", "--help"]])
      assert.deepEqual(readCliArguments(args), { command: "help" });
  });

  test("keeps any other request whole and in order for the production's host", () => {
    for (const tokens of [
      ["render", "--help"],
      ["export", "--module", "shot.ts", "--out", "장면 1", "--module", "shot.ts"],
      ["a-command-of-a-later-release", "-v"],
    ])
      assert.deepEqual(readCliArguments(tokens), {
        command: "production",
        args: tokens,
      });
  });

  test("refuses a standalone flag beside another token", () => {
    assert.equal(readCliArguments(["--version"]).command, "version");
    for (const flag of ["--help", "--version", "-v"])
      assert.throws(() => readCliArguments([flag, "extra"]), {
        message: `${flag} must be the only argument.`,
      });
  });
});
