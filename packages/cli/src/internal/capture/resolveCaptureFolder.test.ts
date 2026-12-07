import assert from "node:assert/strict";
import * as path from "node:path";
import { describe, test } from "node:test";

import { resolveCaptureFolder } from "./resolveCaptureFolder";

describe("resolveCaptureFolder", () => {
  const root: string = path.resolve("film");

  test("names the default folder after the subject under media/capture", () => {
    assert.equal(resolveCaptureFolder(root, null, "hero"), path.join(root, "media", "capture", "hero"));
  });

  test("resolves a relative --out against the production and keeps an absolute one", () => {
    assert.equal(resolveCaptureFolder(root, "shots", "hero"), path.join(root, "shots"));
    const elsewhere: string = path.resolve("elsewhere", "shots");
    assert.equal(resolveCaptureFolder(root, elsewhere, "hero"), elsewhere);
  });
});
