import assert from "node:assert/strict";
import * as path from "node:path";
import { describe, test } from "node:test";

import { assertDeclaredCaptureRecord } from "./assertDeclaredCaptureRecord";

describe("assertDeclaredCaptureRecord", () => {
  const declared: string = path.resolve("film", "media", "capture", "hero", "record.json");

  test("admits the declared file however its path is spelled", () => {
    assert.doesNotThrow(() =>
      assertDeclaredCaptureRecord(declared, path.resolve("film", "media", ".", "capture", "x", "..", "hero", "record.json")),
    );
  });

  test("refuses another round's record or another folder, naming both files", () => {
    for (const file of [
      path.resolve("film", "media", "capture", "hero", "rounds", "r2", "record.json"),
      path.resolve("film", "shots", "record.json"),
    ])
      assert.throws(() => assertDeclaredCaptureRecord(declared, file), {
        message: `The configured capture would write ${file}. The check declares ${declared}.`,
      });
  });
});
