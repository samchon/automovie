import assert from "node:assert/strict";
import * as path from "node:path";
import { describe, test } from "node:test";

import { describeCaptureRecord } from "./describeCaptureRecord";

describe("describeCaptureRecord", () => {
  const folder: string = path.resolve("film", "media", "capture", "hero");

  test("counts drawn cells and lists each sheet and each undrawn cell with its cause", () => {
    assert.deepEqual(
      describeCaptureRecord({
        record: {
          subject: { name: "hero" },
          sheets: ["sheet-0.png"],
          rows: [
            { name: "front@0", success: true },
            { name: "side@1", success: false, cause: "timed out" },
            { name: "back@2", success: true },
          ],
          comparison: null,
        },
        folder,
        backend: "swiftshader; Chromium 131.0",
        resumed: null,
        sealed: null,
      }),
      [
        `capture hero: 2 of 3 cells drawn into ${folder}`,
        "backend swiftshader; Chromium 131.0",
        path.join(folder, "sheet-0.png"),
        "not drawn side@1: timed out",
      ],
    );
  });

  test("adds the resumed count, the world-root manifest, and each unmatched or changed comparison", () => {
    assert.deepEqual(
      describeCaptureRecord({
        record: {
          subject: { name: "hero" },
          sheets: [],
          rows: [{ name: "front@0", success: true }],
          comparison: {
            entries: [
              { state: "unmatched", current: null, earlier: "old@0", cause: "no current cell" },
              { state: "paired", mode: "difference", current: "front@0", earlier: "front@0", changed: 12, ratio: 0.5, maximum: 40, bounds: null, difference: null },
              { state: "paired", mode: "difference", current: "same@0", earlier: "same@0", changed: 0, ratio: 0, maximum: 0, bounds: null, difference: null },
              { state: "paired", mode: "side-by-side", current: "pair@0", earlier: "pair@0" },
            ],
            findings: { success: false, lacking: ["current"] },
          },
        },
        folder,
        backend: "ffmpeg ffmpeg",
        resumed: 1,
        sealed: { file: "world.json", sha256: "ab" },
      }),
      [
        `capture hero: 1 of 1 cells drawn into ${folder}`,
        "backend ffmpeg ffmpeg",
        "resumed 1 of 1 cells",
        "world root manifest world.json sha256 ab",
        "unmatched old@0: no current cell",
        "changed front@0: 12 pixels",
        "findings not compared: no diagnostics in this capture",
      ],
    );
  });
});
