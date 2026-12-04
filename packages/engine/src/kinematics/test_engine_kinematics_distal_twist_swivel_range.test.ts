import { AutoMovieEngineDistalTwistSwivelRange } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_distal_twist_swivel_range(): void {
  const D: number = Math.PI / 180;
  const circle: Omit<AutoMovieEngineDistalTwistSwivelRange.IProps, "range"> = {
    axis: { x: 1, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    ahead: { x: 0, y: 0, z: 1 },
  };
  const carried = (s: number): IAutoMovieVector3 => ({
    x: 0,
    y: Math.sin(s * D),
    z: Math.cos(s * D),
  });
  const range: AutoMovieEngineDistalTwistSwivelRange.IRange =
    AutoMovieEngineDistalTwistSwivelRange.prepare({
      ...circle,
      range: [-30, 30],
    })(carried);

  // 1.
  assert.deepEqual(
    [0, 20, 340, 45, 90, 180].map(range.admits),
    [
    true,
    true,
    true,
    false,
    false,
    false,
],
    "admits",
  );

  // 2.
  function has(s: number): boolean {
    return range.breaks.some((b: number): boolean => Math.abs(b - s) <= 1e-9);
  }
  assert.ok(has(30) && has(330), "breaks");

  // 3.
  const miss = range.miss([-10, 10], 1);
  assert.ok(miss(0, 2) === 0 && miss(100, 102) > 0, "miss");

  const positiveTwist: AutoMovieEngineDistalTwistSwivelRange.IRange =
    AutoMovieEngineDistalTwistSwivelRange.prepare({
      ...circle,
      range: [0, 30],
    })(carried);
  assert.deepEqual(
    [-20, 20, -45].map(positiveTwist.admits),
    [true, false, false],
    "the forward twist sign and its upper range end matter independently",
  );
}
