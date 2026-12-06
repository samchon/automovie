import assert from "node:assert/strict";
import * as path from "node:path";
import { describe, test } from "node:test";

import { captureRecordPath } from "./captureRecordPath";

describe("captureRecordPath", () => {
  test("keeps the unnamed round's record in the folder and a named round's under rounds", () => {
    const folder: string = path.join("media", "capture", "hero");
    assert.equal(captureRecordPath(folder, null), path.join("media", "capture", "hero", "record.json"));
    assert.equal(
      captureRecordPath(folder, "r2"),
      path.join("media", "capture", "hero", "rounds", "r2", "record.json"),
    );
  });
});
