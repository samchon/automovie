
import assert from "node:assert/strict";
import { test } from "vitest";
import { readTextureFormatBytes } from "./readTextureFormatBytes";

void test("accounts for each actual channel width and leaves an unreported format unknown", () => {
  const layouts = [
    ["r16f", 1, 2], ["rgba8", 4, 1], ["rg16f", 2, 2],
    ["rgba16f", 4, 2], ["rgba32f", 4, 4],
  ] as const;
  for (const [format, channels, bytes] of layouts)
    assert.equal(readTextureFormatBytes(format), channels * bytes, format);
  assert.equal(readTextureFormatBytes(undefined), null);
});
