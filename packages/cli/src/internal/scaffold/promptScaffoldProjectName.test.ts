import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { DEFAULT_PROJECT_NAME } from "./DEFAULT_PROJECT_NAME";
import { promptScaffoldProjectName } from "./promptScaffoldProjectName";

describe("promptScaffoldProjectName", () => {
  test("takes the default name without prompting when the terminal is not interactive", async () => {
    // The test runner's child process has piped, non-TTY standard streams.
    assert.notEqual(process.stdin.isTTY, true);
    assert.equal(await promptScaffoldProjectName(), DEFAULT_PROJECT_NAME);
  });
});
