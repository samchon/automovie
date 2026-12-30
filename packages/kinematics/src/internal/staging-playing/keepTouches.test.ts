import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsTouchFinding } from "../../services/AutoMovieKinematicsTouchFinding";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { carryTouches } from "./carryTouches";

const on = (body: number): IAutoMovieResolvedFrameFixed => ({ type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN });
const touch = (second: number, more: Partial<AutoMovieKinematicsTouchFinding.IFoundTouch> = {}): AutoMovieKinematicsTouchFinding.IFoundTouch =>
  ({ meeting: "meets", moment: null, second, until: null, a: on(0), b: on(1), ...more });

describe("Touches from one plan to the next", (): void => {
  test("a cancelled contact never asks either leg for a body or a frame", () => {
    let reads = 0;
    const leg = { get bodies(): IAutoMovieResolvedStaging["bodies"] { ++reads; return []; } };
    const cancelled = { ...touch(2.5), get a() { ++reads; return on(0); } };
    assert.deepEqual(carryTouches({ touches: [cancelled], from: leg, to: leg, second: 2 }), []);
    assert.equal(reads, 0);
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
