import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedMotion } from "../../animals/AutoMovieArchetypeQuadrupedMotion";
import { prepareSwingQuadrupedMotionArchetype } from "./prepareSwingQuadrupedMotionArchetype";

/** The rest-to-rest quintic 10u³ - 15u⁴ + 6u⁵, exact at dyadic u. */
function quintic(u: number): number {
  return u * u * u * (10 + u * (-15 + 6 * u));
}

describe("prepareSwingQuadrupedMotionArchetype", (): void => {
  test("follows the minimum-jerk quintic and lifts symmetrically to the apex", (): void => {
    const swing: (u: number) => AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      prepareSwingQuadrupedMotionArchetype();
    for (const u of [0, 1 / 8, 1 / 4, 1 / 2, 3 / 4, 7 / 8, 1])
      assert.deepEqual(swing(u), {
        along: quintic(u),
        rise: quintic(2 * Math.min(u, 1 - u)),
      });
    assert.deepEqual(swing(1 / 2), { along: 1 / 2, rise: 1 });
  });

  test("progresses monotonically and lifts the same in reversed time", (): void => {
    const swing: (u: number) => AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      prepareSwingQuadrupedMotionArchetype();
    let previous: number = 0;
    for (let index: number = 0; index <= 4096; index++) {
      const u: number = index / 4096;
      const forward: AutoMovieArchetypeQuadrupedMotion.ISwingResult = swing(u);
      assert.ok(forward.along >= previous, `progress reversed at ${u}`);
      assert.equal(forward.rise, swing(1 - u).rise, `lift asymmetric at ${u}`);
      previous = forward.along;
    }
  });

  test("stays inside the unit shares next to touchdown, lift-off and the apex", (): void => {
    // Without the mirrored half, 1 - share(u) cancels near u = 1 and can
    // overshoot; the bounds are semantic, so no slack is allowed.
    const swing: (u: number) => AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      prepareSwingQuadrupedMotionArchetype();
    for (let exponent: number = 2; exponent <= 53; exponent++) {
      const gap: number = 2 ** -exponent;
      for (const u of [gap, 1 - gap, 1 / 2 - gap, 1 / 2 + gap]) {
        const { along, rise }: AutoMovieArchetypeQuadrupedMotion.ISwingResult =
          swing(u);
        assert.ok(along >= 0 && along <= 1 && rise >= 0 && rise <= 1, `${u}`);
      }
    }
  });

  test("returns a fresh result for every read", (): void => {
    const swing: (u: number) => AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      prepareSwingQuadrupedMotionArchetype();
    const first: AutoMovieArchetypeQuadrupedMotion.ISwingResult = swing(1 / 4);
    first.along = -1;
    first.rise = -1;
    assert.deepEqual(swing(1 / 4), { along: quintic(1 / 4), rise: 1 / 2 });
  });

  test("refuses a share outside the swing", (): void => {
    const swing: (u: number) => AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      prepareSwingQuadrupedMotionArchetype();
    for (const u of [-(2 ** -1074), 1 + 2 ** -52])
      assert.throws((): unknown => swing(u), RangeError);
  });
});
