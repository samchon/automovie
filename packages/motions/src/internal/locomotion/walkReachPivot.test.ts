import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { WALK_REACH_HEEL_UP } from "./WALK_REACH_HEEL_UP";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";
import { walkReachPivot } from "./walkReachPivot";

/** Rounding of a wrapped angle and a share, degrees. */
const ROUNDING: number = 1e-9;

describe("walkReachPivot", () => {
  test("asks no pivot while the hips' twist covers the turn", () => {
    for (const planned of [0, WALK_REACH_TWIST / 2, -WALK_REACH_TWIST])
      assert.ok(Math.abs(walkReachPivot(planned, { heading: 0, pitch: -WALK_REACH_HEEL_UP })) <= ROUNDING);
  });

  test("pivots the excess past the twist in full on a heel up its whole rise", () => {
    assert.ok(
      Math.abs(walkReachPivot(WALK_REACH_TWIST + 20, { heading: 0, pitch: -WALK_REACH_HEEL_UP }) - 20) <=
        ROUNDING,
    );
    // Either way.
    assert.ok(
      Math.abs(walkReachPivot(-WALK_REACH_TWIST - 20, { heading: 0, pitch: -WALK_REACH_HEEL_UP }) + 20) <=
        ROUNDING,
    );
  });

  test("pivots in proportion to the heel's rise, never past its full rise nor on a flat foot", () => {
    const planned: number = WALK_REACH_TWIST + 20;
    assert.ok(Math.abs(walkReachPivot(planned, { heading: 0, pitch: -WALK_REACH_HEEL_UP / 2 }) - 10) <= ROUNDING);
    assert.ok(Math.abs(walkReachPivot(planned, { heading: 0, pitch: -2 * WALK_REACH_HEEL_UP }) - 20) <= ROUNDING);
    assert.ok(Math.abs(walkReachPivot(planned, { heading: 0, pitch: 10 })) <= ROUNDING);
  });

  test("reads the turn on the short way round", () => {
    // Planned a whole turn on from the excess case asks the same pivot.
    assert.ok(
      Math.abs(
        walkReachPivot(WALK_REACH_TWIST + 20 + 360, { heading: 0, pitch: -WALK_REACH_HEEL_UP }) - 20,
      ) <= ROUNDING,
    );
  });
});
