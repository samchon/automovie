import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";
import { promptScaffoldProjectName } from "./promptScaffoldProjectName";

describe("promptScaffoldProjectName", () => {
  test("takes the default name without prompting when the terminal is not interactive", async () => {
    // The test runner's child process has piped, non-TTY standard streams.
    assert.notEqual(process.stdin.isTTY, true);
    assert.equal(await promptScaffoldProjectName(), AutoMovieCliScaffold.DEFAULT_PROJECT_NAME);
  });
});
