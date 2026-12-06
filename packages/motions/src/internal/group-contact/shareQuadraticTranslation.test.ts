import type { IAutoMovieMotionHumanPreparedPosture, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { shareQuadraticTranslation } from "./shareQuadraticTranslation";

const v = (x: number, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });
const cell = (
  origin: number,
  linear: IAutoMovieVector3,
  quadratic: IAutoMovieVector3 = v(0),
): IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell => ({ origin, linear, quadratic });

describe("shareQuadraticTranslation", () => {
  test("never matches a translation that does not move", () => {
    const still = cell(0, v(0));
    assert.equal(shareQuadraticTranslation(still, still), false);
  });

  test("matches affine cells by their velocity alone, wherever they are rebased", () => {
    assert.equal(shareQuadraticTranslation(cell(0, v(1, 2)), cell(3.5, v(1, 2))), true);
    assert.equal(shareQuadraticTranslation(cell(0, v(1, 2)), cell(0, v(1, 2.5))), false);
  });

  test("matches quadratic cells whose film-time linear term L - 2Qo agrees", () => {
    // Q (t - 0)^2 and Q (t - 1)^2 + 2Q (t - 1) are both Q t^2 - Q.
    const own = cell(0, v(0), v(1));
    assert.equal(shareQuadraticTranslation(own, cell(1, v(2), v(1))), true);
    assert.equal(shareQuadraticTranslation(own, cell(1, v(2.5), v(1))), false);
    // The same polynomial rebased to 0.375 s, an exact dyadic shift.
    assert.equal(shareQuadraticTranslation(cell(0, v(0.5, 0, 1), v(2, 0, 0.5)), cell(0.375, v(2, 0, 1.375), v(2, 0, 0.5))), true);
  });

  test("refuses differing accelerations", () => {
    assert.equal(shareQuadraticTranslation(cell(0, v(0), v(1)), cell(0, v(0), v(1, 0, 1e-300))), false);
  });
});
