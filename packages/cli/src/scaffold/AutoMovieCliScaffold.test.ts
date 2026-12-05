import assert from "node:assert/strict";
import * as path from "node:path";
import { describe, test } from "node:test";

import { deriveScaffoldProjectName } from "../internal/scaffold/deriveScaffoldProjectName";
import { readScaffoldAddArguments } from "../internal/scaffold/readScaffoldAddArguments";
import { readScaffoldCreateArguments } from "../internal/scaffold/readScaffoldCreateArguments";
import { selectScaffoldProjectName } from "../internal/scaffold/selectScaffoldProjectName";
import { AutoMovieCliScaffold } from "./AutoMovieCliScaffold";

describe("AutoMovieCliScaffold", () => {
  test("delegates argument reading and project naming to their internal owners", () => {
    assert.deepEqual(
      AutoMovieCliScaffold.readCreateArguments(["studio", "--workspace"]),
      readScaffoldCreateArguments(["studio", "--workspace"]),
    );
    assert.deepEqual(
      AutoMovieCliScaffold.readAddArguments(["series/napoleon", "--force"]),
      readScaffoldAddArguments(["series/napoleon", "--force"]),
    );
    assert.equal(
      AutoMovieCliScaffold.deriveProjectName("films/My Film"),
      deriveScaffoldProjectName("films/My Film"),
    );
    const cwd: string = path.resolve("Workspace Root");
    for (const props of [
      { directory: ".", cwd },
      { directory: "../Other", cwd },
      { directory: "films", cwd, name: "studio" },
    ])
      assert.equal(
        AutoMovieCliScaffold.selectProjectName(props),
        selectScaffoldProjectName(props),
      );
  });
});
