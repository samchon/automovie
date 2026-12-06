import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solvePitchEquineLibertyRows } from "./solvePitchEquineLibertyRows";

const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("solvePitchEquineLibertyRows", (): void => {
  test("solves both pitches of a point one metre up and ahead that bring it to a metre's height", (): void => {
    // |(1, 1)| = sqrt 2 at 45 degrees; the circle meets y = 1 at 0 and 90 degrees.
    const offset: IAutoMovieVector3 = { x: 0, y: 1, z: 1 };
    assert.ok(Math.abs(solvePitchEquineLibertyRows(offset, FORWARD, 1, true) - 90) <= 1e-12);
    assert.ok(Math.abs(solvePitchEquineLibertyRows(offset, FORWARD, 1, false)) <= 1e-12);
  });

  test("lifts the offset to the asked height when turned by the solved pitch about the lateral axis", (): void => {
    const offset: IAutoMovieVector3 = { x: 0.2, y: -0.4, z: 0.9 };
    for (const up of [true, false]) {
      const pitch: number = solvePitchEquineLibertyRows(offset, FORWARD, 0.3, up);
      // A positive pitch turns +z toward +y: about -x.
      const turned = AutoMovieEngineQuaternion.rotateVector(AutoMovieEngineQuaternion.prepareAxisAngle({ x: -1, y: 0, z: 0 })(pitch), offset);
      assert.ok(Math.abs(turned.y - 0.3) <= 1e-12, `${up}`);
    }
  });

  test("points the offset straight at an unreachable height instead of failing", (): void => {
    const offset: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    assert.ok(Math.abs(solvePitchEquineLibertyRows(offset, FORWARD, 2, true) - 90) <= 1e-12);
    assert.ok(Math.abs(solvePitchEquineLibertyRows(offset, FORWARD, 2, false) - 90) <= 1e-12);
  });
});
