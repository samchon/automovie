import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { showGltfShots } from "./showGltfShots";

describe("showGltfShots", (): void => {
  test("keeps cuts and gaps, and changes the shot in the middle of an overlap", (): void => {
    assert.deepEqual(
      showGltfShots([{ start: 0, end: 24 }, { start: 12, end: 36 }, { start: 36, end: 40 }, { start: 45, end: 48 }]),
      [[0, 18], [18, 36], [36, 40], [45, 48]],
    );
    // The middle of an odd overlap lies inside a frame, which stays with the earlier shot.
    assert.deepEqual(showGltfShots([{ start: 0, end: 10 }, { start: 5, end: 20 }]), [[0, 8], [8, 20]]);
  });

  test("leaves out a shot that ends inside the one before it", (): void => {
    assert.deepEqual(
      showGltfShots([{ start: 0, end: 24 }, { start: 6, end: 12 }, { start: 20, end: 30 }]),
      [[0, 22], null, [22, 30]],
    );
  });
});
