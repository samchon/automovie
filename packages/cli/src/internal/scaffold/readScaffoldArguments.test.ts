import assert from "node:assert/strict";
import { test } from "vitest";

import { readScaffoldArguments } from "./readScaffoldArguments";

test("reads options on either side of one folder", (): void => {
  assert.deepEqual(
    readScaffoldArguments("create", ["--name", "studio", ".", "--force", "--workspace"]),
    { command: "create", directory: ".", workspace: true, force: true, name: "studio" },
  );
  assert.deepEqual(readScaffoldArguments("add", ["ads/spring/rain"]), {
    command: "add",
    directory: "ads/spring/rain",
    force: false,
  });
  assert.deepEqual(readScaffoldArguments("add", ["--force", "--", "-rain"]), {
    command: "add",
    directory: "-rain",
    force: true,
  });
});

test("refuses unknown options, a missing value and any count but one folder", (): void => {
  const cases: readonly [readonly string[], RegExp][] = [
    [[], /exactly one folder; received \[\]/u],
    [[" "], /exactly one folder/u],
    [["a", "b"], /exactly one folder; received \["a","b"\]/u],
    [["film", "--workspace"], /--workspace/u],
    [["film", "--name"], /--name/u],
    [["film", "--name", "--force"], /--name/u],
  ];
  for (const [args, reason] of cases)
    assert.throws((): unknown => readScaffoldArguments("add", args), reason);
});
