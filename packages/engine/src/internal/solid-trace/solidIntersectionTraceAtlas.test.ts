import type { IAutoMovieSolidAtlas, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidIntersectionTraceAtlas } from "./solidIntersectionTraceAtlas";

const surface: IAutoMovieSolidSurface = { name: "trunk", orientation: 1, jet: () => assert.fail("never evaluated") };

describe("solidIntersectionTraceAtlas", () => {
  test("keeps an atlas and wraps a surface as a one-face atlas keeping everything", () => {
    const atlas: IAutoMovieSolidAtlas = { name: "a", faces: [surface], kept: () => false, across: () => null };
    assert.equal(solidIntersectionTraceAtlas({ type: "atlas", atlas }), atlas);
    assert.equal(solidIntersectionTraceAtlas(atlas), atlas);
    for (const host of [surface, { type: "surface" as const, surface }]) {
      const wrapped: IAutoMovieSolidAtlas = solidIntersectionTraceAtlas(host);
      assert.equal(wrapped.name, "trunk");
      assert.deepEqual(wrapped.faces, [surface]);
      assert.equal(wrapped.kept(0, 0, 0), true);
      assert.equal(wrapped.across(0, 0, 0), null);
    }
  });
});
