import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { closeConstructionSkinOwnedPoint } from "./closeConstructionSkinOwnedPoint";

describe("closeConstructionSkinOwnedPoint", () => {
  const jet = (): IAutoMovieSolidSurface.IJet => ({
    p: [0, 0, 0],
    u: [0, 0, 1],
    v: [0, 0, 0],
    uu: [0, 0, 0],
    uv: [0, 0, 0],
    vv: [0, 0, 0],
  });

  test("replays the tip through the surface's point reader at phase zero", () => {
    const surface: IAutoMovieSolidSurface = {
      name: "tip",
      orientation: 1,
      jet,
      point: (u: number, v: number): [number, number, number] => [u, v, 7],
    };
    assert.deepEqual(closeConstructionSkinOwnedPoint(surface, 3), [3, 0, 7]);
  });

  test("refuses a surface without a point reader", () => {
    assert.throws(
      () => closeConstructionSkinOwnedPoint({ name: "tip", orientation: 1, jet }, 3),
      /An owned original cap requires its surface Point0 reader\./,
    );
  });
});
