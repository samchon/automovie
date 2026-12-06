import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTargetEquineExpressionAdmission } from "./prepareTargetEquineExpressionAdmission";

describe("prepareTargetEquineExpressionAdmission", (): void => {
  test("holds a fixed point at every time", (): void => {
    const point: IAutoMovieVector3 = { x: 1, y: 1.5, z: -2 };
    const target = prepareTargetEquineExpressionAdmission({ target: { kind: "point", point } });
    assert.deepEqual(target(0), point);
    assert.deepEqual(target(7.5), point);
  });

  test("follows a moving point by film seconds", (): void => {
    const at = (t: number): IAutoMovieVector3 => ({ x: t, y: 1.5, z: 2 * t });
    const target = prepareTargetEquineExpressionAdmission({ target: { kind: "track", at } });
    assert.deepEqual(target(0.5), { x: 0.5, y: 1.5, z: 1 });
    assert.deepEqual(target(3), { x: 3, y: 1.5, z: 6 });
  });
});
