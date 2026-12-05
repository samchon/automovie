import assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "node:test";

import { selectScaffoldProjectName } from "./selectScaffoldProjectName";

test("prefers a supplied name, prompts in place, and derives names elsewhere", () => {
  const cwd: string = path.resolve("Workspace Root");
  for (const directory of [".", "./", cwd])
    assert.equal(selectScaffoldProjectName({ directory, cwd }), undefined);
  for (const directory of [".", "films"])
    assert.equal(
      selectScaffoldProjectName({ directory, cwd, name: "studio" }),
      "studio",
    );
  assert.equal(
    selectScaffoldProjectName({ directory: "films/My Film", cwd }),
    "my-film",
  );
  assert.equal(
    selectScaffoldProjectName({ directory: "../Other", cwd }),
    "other",
  );
});
