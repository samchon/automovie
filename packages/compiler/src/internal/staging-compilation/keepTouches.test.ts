import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsTouchFinding } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { carryTouches } from "./carryTouches";

const on = (body: number): IAutoMovieResolvedFrameFixed => ({ type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN });
const touch = (second: number, more: Partial<AutoMovieKinematicsTouchFinding.IFoundTouch> = {}): AutoMovieKinematicsTouchFinding.IFoundTouch =>
  ({ meeting: "meets", moment: null, second, until: null, a: on(0), b: on(1), ...more });
/** What stays when the third moment goes from one second to another. */
const kept = (touches: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[], from: number, to: number): readonly AutoMovieKinematicsTouchFinding.IFoundTouch[] =>
  AutoMovieKinematicsTouchFinding.keep({ touches, before: Float64Array.of(0, 4, from, 9), after: Float64Array.of(0, 4, to), count: 3, tolerance: 0.001 });

describe("Touches from one plan to the next", (): void => {
  test("while the declared moments stand, all of them stay", (): void => {
    const touches = [touch(1), touch(3, { until: 3.5 })];
    assert.equal(kept(touches, 2, 2.0005), touches);
    // One that moves behind all of them changes nothing before it.
    assert.equal(kept(touches, 5, 6), touches);
  });

  test("behind the first moment that moves only what hangs on a moment stays", (): void => {
    const [early, late, goal, parts] = [touch(1), touch(3), touch(3, { moment: "hits" }), touch(1.5, { until: 2.5 })];
    for (const [from, to] of [[2, 2.5], [2.5, 2], [2, 6]] as const)
      assert.deepEqual(kept([early, parts, late, goal], from, to), [early, { ...parts, until: null }, goal]);
  });

  test("a new leg takes those that have happened, in the numbers of its bodies", (): void => {
    const bodies = (...ids: readonly string[]): Pick<IAutoMovieResolvedStaging, "bodies"> =>
      ({ bodies: ids.map((id) => ({ id })) as unknown as IAutoMovieResolvedStaging["bodies"] });
    const carried = carryTouches({
      touches: [touch(1, { until: 1.5 }), touch(2, { until: 5 }), touch(3)], from: bodies("hand", "block"), to: bodies("rope", "hand", "block"), second: 2,
    });
    assert.deepEqual(carried.map(({ second, until, a, b }) => [second, until, a.body, b.body]), [[1, 1.5, 1, 2], [2, null, 1, 2]]);
    // Two solid bodies that touch at its begin are kept apart until their way without the touch is back.
    const [apart] = carryTouches({
      touches: [touch(2, { until: 5, outside: "a" })], from: bodies("hand", "block"), to: bodies("hand", "block"), second: 2,
    });
    assert.equal(apart!.until, 5);
    assert.deepEqual(carryTouches({ touches: [touch(1)], from: bodies("hand", "block"), to: bodies("hand"), second: 2 }), []);
  });
});
