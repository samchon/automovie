import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { bentByShare } from "./bentByShare";

const arch = {
  name: "spread",
  part: "arch",
  about: { x: 0, y: 0, z: 1 },
  length: 0.2,
  held: 0.5,
} as const;

describe("bentByShare", () => {
  test("leaves a part without a stated way stiff", () => {
    assert.deepEqual(bentByShare({ ...arch, sag: undefined }), {});
  });

  test("bends the whole part by the full way at a share of one", () => {
    const { bends, rig } = bentByShare({ ...arch, sag: 0.01 });
    assert.equal(bends?.[0]?.sag, 0.01);
    assert.equal(bends?.[0]?.length, undefined);
    assert.deepEqual(bends?.[0]?.by, { coordinate: { of: "spread" }, full: 1 });
    assert.deepEqual(rig?.channels?.[0]?.range, { least: 0, most: 1 });
  });

  test("bends a stated stretch of it, either way where that is asked", () => {
    const { bends, rig } = bentByShare({ ...arch, sag: 0.01, start: 0.05, bothWays: true });
    assert.equal(bends?.[0]?.start, 0.05);
    assert.equal(bends?.[0]?.length, 0.2);
    assert.deepEqual(rig?.channels?.[0]?.range, { least: -1, most: 1 });
  });
});
