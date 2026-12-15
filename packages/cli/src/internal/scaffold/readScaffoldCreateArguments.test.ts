import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieCommand } from "../../command/IAutoMovieCommand";
import { readScaffoldCreateArguments } from "./readScaffoldCreateArguments";

test("admits create options around one workspace target", () => {
  const expected: IAutoMovieCommand = {
    command: "create",
    directory: ".",
    workspace: true,
    force: true,
    name: " studio ",
  };
  assert.deepEqual(
    readScaffoldCreateArguments([
      "--name",
      " studio ",
      ".",
      "--force",
      "--workspace",
    ]),
    expected,
  );
});

test("explains invalid create target and option forms", () => {
  const cases: readonly [readonly string[], RegExp][] = [
    [[], /exactly one target directory; received 0/u],
    [[" "], /non-blank target directory/u],
    [["one", "two"], /exactly one target directory; received 2/u],
    [["project", "--language", "english"], /accepts --workspace/u],
    [["-project"], /\.\/-project/u],
    [["project", "--force", "--force"], /--force may be supplied only once/u],
    [
      ["project", "--workspace", "--workspace"],
      /--workspace may be supplied only once/u,
    ],
    ...[[], ["--force"], [" "]].map((value: string[]): [string[], RegExp] => [
      ["project", "--name", ...value],
      /--name needs one non-blank/u,
    ]),
    [
      ["project", "--name", "a", "--name", "b"],
      /--name may be supplied only once/u,
    ],
  ];
  for (const [args, reason] of cases)
    assert.throws(() => readScaffoldCreateArguments(args), reason);
});
