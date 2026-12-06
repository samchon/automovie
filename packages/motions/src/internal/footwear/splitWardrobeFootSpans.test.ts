import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import { splitWardrobeFootSpans } from "./splitWardrobeFootSpans";

const SEED: IAutoMovieSwivelSeed = { swivel: 0.25 } as IAutoMovieSwivelSeed;
const SHOE: IAutoMovieMotionHumanColliders.IFramed = {
  pose: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  shapes: [],
};

describe("splitWardrobeFootSpans", () => {
  test("keeps every span a second does not fall strictly inside", () => {
    const span = { start: 1, ready: 2, relax: 3, end: 4, hold: SEED };
    for (const at of [0, 1, 4, 5]) {
      const [kept, ...none] = splitWardrobeFootSpans([span], at);
      assert.equal(kept, span);
      assert.equal(none.length, 0);
    }
  });

  test("cuts the hold, dealing the knots and keeping the seed where the hold begins", () => {
    assert.deepStrictEqual(
      splitWardrobeFootSpans(
        [{ start: 0, ready: 1, relax: 3, end: 4, knots: [0.5, 1.5, 2, 2.5, 3.5], hold: SEED }],
        2,
      ),
      [
        { start: 0, ready: 1, relax: 2, end: 2, knots: [0.5, 1.5], hold: SEED },
        { start: 2, ready: 2, relax: 3, end: 4, knots: [2.5, 3.5] },
      ],
    );
  });

  test("cuts the reach before the hold and hands the seed to the later part", () => {
    assert.deepStrictEqual(
      splitWardrobeFootSpans([{ start: 0, ready: 2, relax: 3, end: 4, hold: SEED }], 1),
      [
        { start: 0, ready: 1, relax: 1, end: 1 },
        { start: 1, ready: 2, relax: 3, end: 4, hold: SEED },
      ],
    );
  });

  test("gives both parts the seed when the cut is the hold's first instant", () => {
    const [before, after] = splitWardrobeFootSpans(
      [{ start: 0, ready: 1, relax: 3, end: 4, hold: SEED }],
      1,
    );
    assert.deepStrictEqual(before, { start: 0, ready: 1, relax: 1, end: 1, hold: SEED });
    assert.deepStrictEqual(after, { start: 1, ready: 1, relax: 3, end: 4, hold: SEED });
    assert.equal(before!.hold, SEED);
    assert.equal(after!.hold, SEED);
  });

  test("cuts the return after the hold, keeping the attached object on both parts", () => {
    assert.deepStrictEqual(
      splitWardrobeFootSpans(
        [{ start: 0, ready: 1, relax: 2, end: 4, hold: SEED, held: SHOE }],
        3,
      ),
      [
        { start: 0, ready: 1, relax: 2, end: 3, hold: SEED, held: SHOE },
        { start: 3, ready: 3, relax: 3, end: 4, held: SHOE },
      ],
    );
  });

  test("splits only the span containing the second and keeps the order", () => {
    const first = { start: 0, ready: 1, relax: 1, end: 1 };
    const last = { start: 3, ready: 3, relax: 3, end: 5 };
    const result = splitWardrobeFootSpans(
      [first, { start: 1, ready: 1, relax: 2, end: 3 }, last],
      2.5,
    );

    assert.equal(result.length, 4);
    assert.equal(result[0], first);
    assert.deepStrictEqual(result.slice(1, 3), [
      { start: 1, ready: 1, relax: 2, end: 2.5 },
      { start: 2.5, ready: 2.5, relax: 2.5, end: 3 },
    ]);
    assert.equal(result[3], last);
  });
});
