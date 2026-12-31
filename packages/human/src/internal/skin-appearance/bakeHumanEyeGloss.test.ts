import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { bakeHumanEyeGloss } from "./bakeHumanEyeGloss";

test("one quadrant resolves the radial corneal film on even and odd images", () => {
  for (const size of [32, 65]) {
    const root = vi.spyOn(Math, "sqrt");
    let film: Uint8Array;
    try {
      film = bakeHumanEyeGloss(size, { limbusRadius: 6, radial: 12 });
      const half: number = Math.ceil(size / 2);
      assert.ok(root.mock.calls.length <= half * half);
    } finally {
      root.mockRestore();
    }
    const green = (x: number, y: number): number => film[3 * (y * size + x) + 1]!;
    const middle = Math.floor(size / 2);
    assert.equal(green(middle, middle), 13);
    assert.equal(green(0, middle), 255);
    assert.ok(film.some((byte) => byte > 13 && byte < 255));
    for (let y = 0; y < size; ++y)
      for (let x = 0; x < size; ++x) {
        assert.equal(green(x, y), green(size - 1 - x, y));
        assert.equal(green(x, y), green(y, size - 1 - x));
      }
  }
});
