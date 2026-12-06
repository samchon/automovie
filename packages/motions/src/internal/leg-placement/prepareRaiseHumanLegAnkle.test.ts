import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRaiseHumanLegAnkle } from "./prepareRaiseHumanLegAnkle";

describe("prepareRaiseHumanLegAnkle", (): void => {
  const raise: (ankle: IAutoMovieVector3, ratio: number) => IAutoMovieVector3 =
    prepareRaiseHumanLegAnkle(0.125);
  const ankle: IAutoMovieVector3 = { x: 0.5, y: 0.0625, z: -1 };

  test("leaves the ankle on its path at both ends of the swing", (): void => {
    assert.deepEqual(raise(ankle, 0), ankle);
    assert.deepEqual(raise(ankle, 1), ankle);
  });

  test("peaks at the clearance at mid-swing, on a parabola", (): void => {
    assert.deepEqual(raise(ankle, 0.5), { x: 0.5, y: 0.1875, z: -1 });
    // 4·c·u(1−u) at u = 1/4 is 3c/4.
    assert.equal(raise(ankle, 0.25).y, 0.0625 + 0.09375);
    assert.equal(raise(ankle, 0.25).y, raise(ankle, 0.75).y);
  });
});
