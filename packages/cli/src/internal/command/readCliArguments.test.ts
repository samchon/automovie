import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieCommand } from "../../command/IAutoMovieCommand";
import { readCliArguments } from "./readCliArguments";

describe("readCliArguments", () => {
  test("routes doctor and the preflight alias without invoking normal production checks", () => {
    const expected: IAutoMovieCommand = {
      command: "doctor",
      args: ["--subject", "demo"],
    };
    assert.deepEqual(
      readCliArguments(["doctor", "--subject", "demo"]),
      expected,
    );
    assert.deepEqual(
      readCliArguments(["check", "--preflight", "--subject", "demo"]),
      expected,
    );
    assert.deepEqual(readCliArguments(["doctor", "--help"]), {
      command: "help",
    });
  });

  test("reads a help flag alone after a command as a help request", () => {
    for (const command of ["create", "add", "capture", "render", "motion-take"])
      for (const flag of ["-h", "--help"])
        assert.deepEqual(readCliArguments([command, flag]), {
          command: "help",
        });
    // With another token the flag is the command's own argument again.
    assert.deepEqual(readCliArguments(["render", "--help", "x"]), {
      command: "render",
      args: ["--help", "x"],
    });
    assert.throws(
      () => readCliArguments(["unknown", "--help"]),
      /Unknown command/u,
    );
  });

  test("gives the receiving command its own ordered token array", () => {
    const tokens: string[] = [
      "check",
      "--subject",
      "first",
      "--subject",
      "last",
      "--json",
    ];
    const command: IAutoMovieCommand = readCliArguments(tokens);
    assert.ok(command.command === "check");
    assert.deepEqual(command.args, [
      "--subject",
      "first",
      "--subject",
      "last",
      "--json",
    ]);
    command.args.splice(1, 1, "another");
    assert.equal(tokens[2], "first");
  });

  test("refuses unknown commands and flags used beside another token", () => {
    for (const command of ["unknown", "start", "sync", "inspect-external"])
      assert.throws(
        () => readCliArguments([command]),
        /See automovie --help\./u,
      );
    assert.equal(readCliArguments(["--version"]).command, "version");
    for (const flag of ["--help", "--version", "-v"])
      assert.throws(() => readCliArguments([flag, "extra"]), {
        message: flag + " must be the only argument.",
      });
  });
});
