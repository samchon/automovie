import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { readCliPackageVersion } from "./readCliPackageVersion";

describe("readCliPackageVersion", () => {
  test("reads the version of the manifest two levels above the command directory", () => {
    const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-version-"));
    try {
      fs.mkdirSync(path.join(root, "lib", "command"), { recursive: true });
      fs.writeFileSync(path.join(root, "package.json"), '{"name":"automovie","version":"7.8.9-rc.1"}');
      // A nearer manifest must not be read.
      fs.writeFileSync(path.join(root, "lib", "package.json"), '{"version":"0.0.0"}');
      assert.equal(readCliPackageVersion(path.join(root, "lib", "command")), "7.8.9-rc.1");
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
