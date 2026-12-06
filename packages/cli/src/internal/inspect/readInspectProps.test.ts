import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { readInspectProps } from "./readInspectProps";

describe("readInspectProps", () => {
  test("passes no props without a file and parses the named file against the production", () => {
    withRoot((root: string): void => {
      fs.mkdirSync(path.join(root, "cases"));
      fs.writeFileSync(path.join(root, "cases", "take.json"), '{"take":2,"names":["a"]}');
      assert.equal(readInspectProps(root, null), null);
      assert.deepEqual(readInspectProps(root, path.join("cases", "take.json")), { take: 2, names: ["a"] });
    });
  });

  test("refuses an absent or malformed file by its resolved path", () => {
    withRoot((root: string): void => {
      fs.writeFileSync(path.join(root, "broken.json"), "{");
      for (const file of ["broken.json", "absent.json"])
        assert.throws(() => readInspectProps(root, file), {
          message: `Inspect --props ${path.join(root, file)} is not a readable JSON file`,
        });
    });
  });
});

function withRoot(run: (root: string) => void): void {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-inspect-props-")));
  try {
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
