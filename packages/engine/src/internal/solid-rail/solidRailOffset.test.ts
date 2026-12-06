import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidRailOffset } from "./solidRailOffset";

const circle = (l: number): IAutoMovieSolidSurface.IJet => ({
  p: [Math.cos(l), Math.sin(l), 0],
  u: [-Math.sin(l), Math.cos(l), 0],
  v: [0, 0, 1],
  uu: [-Math.cos(l), -Math.sin(l), 0],
  uv: [0, 0, 0],
  vv: [0, 0, 0],
});

describe("solidRailOffset", () => {
  test("reaches a chord on the unit circle at the subtended arc 2 asin(w / 2)", () => {
    for (const w of [0.25, 1, 1.5]) {
      const l = solidRailOffset(circle, [1, 0], [1, 0, 0], w);
      assert(l !== null && Math.abs(l - 2 * Math.asin(w / 2)) < 1e-12, `width ${w}`);
    }
    assert.equal(solidRailOffset(circle, [1, 0], [1, 0, 0], -1), null);
  });
});
