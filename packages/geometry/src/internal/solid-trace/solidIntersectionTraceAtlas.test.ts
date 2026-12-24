import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidIntersectionTraceAtlas } from "./solidIntersectionTraceAtlas";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const surface: IAutoMovieSolidSurface = { name: "trunk", orientation: 1, jet: () => assert.fail("never evaluated") };

describe("solidIntersectionTraceAtlas", () => {
  test("keeps an atlas and wraps a surface as a one-face atlas keeping everything", () => {
    const atlas: IAutoMovieSolidAtlas = {
      name: "a",
      faces: [surface],
      kept: () => ({ success: true, value: false }),
      across: () => ({ success: true, value: null }),
    };
    assert.equal(solidIntersectionTraceAtlas({ type: "atlas", atlas }), atlas);
    const wrapped: IAutoMovieSolidAtlas = solidIntersectionTraceAtlas({ type: "surface", surface });
    assert.equal(wrapped.name, "trunk");
    assert.deepEqual(wrapped.faces, [surface]);
    assert.deepEqual(wrapped.kept(0, 0, 0), { success: true, value: true });
    assert.deepEqual(wrapped.across(0, 0, 0), { success: true, value: null });
  });
});
