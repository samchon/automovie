import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { intervals } from "./intervals";

describe("intervals", () => {
  // An action placed at 10 s, shown from 10.5 s to 13 s.
  function span(
    plan: Partial<IAutoMovieMotionHumanAuditMotion.ISpanPlan>,
    physical?: boolean,
  ): IAutoMovieMotionHumanAuditMotion.ISpan {
    return {
      name: "lift",
      offset: 10,
      entryTime: 10.5,
      end: 13,
      ...(physical === undefined ? {} : { physical }),
      plan: { end: 3, contacts: [], ...plan },
    };
  }
  const balance: NonNullable<IAutoMovieMotionHumanBalance.Window> = {
    by: "hips",
    start: 2,
    end: 4,
    weight: 1,
    ramp: { in: 0, out: 0 },
  };

  test("judges no time of a span the performance does not judge", () => {
    assert.deepEqual(intervals(span({ physical: true }, false)), []);
  });

  test("judges the whole shown span of a judged span or a law with no window", () => {
    assert.deepEqual(intervals(span({}, true)), [{ start: 10.5, end: 13 }]);
    assert.deepEqual(intervals(span({ physical: true })), [{ start: 10.5, end: 13 }]);
  });

  test("judges a physical window placed on the film and clipped to the span", () => {
    assert.deepEqual(
      intervals(span({ physical: true, physicalWindow: { start: 0, end: 2 } })),
      [{ start: 10.5, end: 12 }],
    );
  });

  test("judges a balance window's phase, or the window itself, after the physical one", () => {
    assert.deepEqual(
      intervals(
        span({
          physical: true,
          physicalWindow: { start: 1, end: 1.5 },
          balanceWindow: balance,
        }),
      ),
      [
        { start: 11, end: 11.5 },
        { start: 12, end: 13 },
      ],
    );
    assert.deepEqual(
      intervals(span({ balanceWindow: { ...balance, phase: { start: 2.5, end: 2.75 } } })),
      [{ start: 12.5, end: 12.75 }],
    );
  });

  test("judges nothing of a window wholly outside the shown span", () => {
    assert.deepEqual(intervals(span({ balanceWindow: { ...balance, start: 5, end: 6 } })), []);
    assert.deepEqual(intervals(span({ physical: true, physicalWindow: null })), []);
  });
});
