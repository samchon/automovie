import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";
import { actingPerformanceState } from "../../test/motions/actingPerformanceState";
import { prepareSeated as humanPerformanceMeetingPrepareSeated } from "./prepareSeated";

/**
 * `HumanPerformanceMeeting.prepareSeated` reads whether a seat bears a performer at a
 * second. It uses an active action when present, or the last scheduled segment
 * otherwise, and clamps the query to that action's plan bounds.
 *
 * A first action from 0 to 2 s seats the performer over the middle half of its
 * plan; a second from 2 to 4 s seats nothing; a third, entered at 4.5 s from
 * its zero at 4 s, seats the performer over its first and last tenths.
 *
 * Scenarios:
 *
 * 1. Seated at 0.5 s and 1 s. The seat is released at 1.5 s, and is
 *    absent at 0.2 s.
 * 2. From 2 s the second action is active: not seated.
 * 3. Between the second's end and the third's entry (4.2 s) no action is active,
 *    and the last placed one is read. Its seat still bears at 4.199 s and
 *    releases at 4.2 s. At 4.5 s the entered action is past that window.
 * 4. After every end the last action's share is clamped to its end.
 * 5. Without actions nobody is seated.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes a released interior endpoint from a retained terminal seat, active unseated actions and the last placed segment read in a gap.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the bound seated reader on three typed placed segments and a no-action control.
 * @evidence contracts/development/testing.md#independent-expectations The first 2 s action bears at shares [0.25, 0.75), or film seconds [0.5, 1.5). In the gap, the final segment's first seat releases at 4 + 2 × 0.1 s. At 9 s the reader holds the terminal seat from 6 s.
 */
describe("prepareSeated", () => {
  test("reads whether a seat bears the performer from the active or last action within its bounds", async () => {
    function seat(start: number, end: number): IAutoMovieMotionHumanPreparedContact {
      return {
        part: "seat",
        kind: "seat",
        start,
        end,
        support: { kind: "ground" },
      };
    }
    const self = await actingPerformanceState(
      [],
      [
        {
          start: 0,
          end: 2,
          duration: 2,
          motion: { contacts: [seat(0.25, 0.75)] },
        },
        { start: 2, end: 4, duration: 2 },
        {
          start: 4,
          entryTime: 4.5,
          end: 6,
          duration: 2,
          motion: { contacts: [seat(0, 0.1), seat(0.9, 1)] },
        },
      ],
    );
    const at = humanPerformanceMeetingPrepareSeated(self.people[0]!.segments);
    assert.deepStrictEqual([1, 0.5, 1.5, 0.2, 2, 3, 4.199, 4.2, 4.5, 9].map(at), [true, true, false, false, false, false, true, false, false, true], "seated by the active action's windows");
    assert.ok(!humanPerformanceMeetingPrepareSeated([])(1), "nobody seated without actions");
  });
});
