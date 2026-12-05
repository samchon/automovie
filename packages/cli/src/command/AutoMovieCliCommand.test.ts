import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readCliArguments } from "../internal/command/readCliArguments";
import { AutoMovieCliCommand } from "./AutoMovieCliCommand";

describe("AutoMovieCliCommand.readArguments", () => {
  test("delegates command parsing and its refusals to readCliArguments", () => {
    const args: readonly string[] = ["render", "--module", "src/scene.ts"];
    assert.deepEqual(
      AutoMovieCliCommand.readArguments(args),
      readCliArguments(args),
    );
    assert.throws(
      () => AutoMovieCliCommand.readArguments(["unknown"]),
      /See automovie --help\./u,
    );
  });
});
