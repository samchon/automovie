import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { prepareHumanArmCarrySpan } from "./prepareHumanArmCarrySpan";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { assertDeepClose } from "../test/motions/assertDeepClose";

/** The rest angles of a member's arm. */
const REST: IAutoMovieMotionHumanArmAngles.IAngles = {
  upper: [0, 0, 0],
  lower: [0, 0, 0],
  hand: [0, 0, 0],
  fingers: {},
};

/**
 * `motionHumanArmCarrySpan` is the span one group problem is solved over: the
 * group's span where every member's own span is it, else from the earliest
 * start and reach to the latest release and end; its knots every member's, once
 * each and sorted, absent where no member has any.
 *
 * The body is built whole (`humanFixtureBody`) only to type a member.
 *
 * Scenarios, the group's span 0, 1, 2, 3:
 *
 * 1. Members without their own spans: the group's span itself.
 * 2. Members on the group's span with knots 2, 0.5 and 0.5, 1.5: the span with
 *    knots 0.5, 1.5, 2.
 * 3. A hold handed over, one member 0, 1, 1.5, 2 and the other 0.5, 1.2, 2.5, 3:
 *    0, 1, 2.5, 3.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names common-span identity, cross-member knot union and a handover with distinct reach and release times.
 * @evidence contracts/development/testing.md#behavioral-verification Calls motionHumanArmCarrySpan with typed members from the stored body and compares identity, span fields and knot arrays.
 * @evidence contracts/development/testing.md#independent-expectations The two knot lists merge to 0.5, 1.5 and 2. For a handover the earliest start and ready and latest relax and end select 0, 1, 2.5 and 3.
 */
describe("prepareHumanArmCarrySpan", () => {
  test("spans the group's members and keeps every member's knots once, sorted", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    function member(
      own?: IAutoMovieMotionHumanArmPlanned.ISpan,
    ): IAutoMovieMotionHumanArmCarry.ICarry {
      return {
        body,
        side: "left",
        start: 0,
        end: 3,
        rest: REST,
        goal: (): IAutoMovieHumanLimbGoal => ({
          point: { x: 0, y: 1, z: 0 },
          bend: { x: 0, y: 1, z: 0 },
        }),
        weight: (): number => 0,
        ...(own === undefined ? {} : { span: own }),
      };
    }
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: 0,
      ready: 1,
      relax: 2,
      end: 3,
    };
  
    // 1. The group's span.
    assert.ok(prepareHumanArmCarrySpan([member(), member()])(span) === span, "no own spans, the group's");
  
    // 2. The knots merged.
    assertDeepClose(prepareHumanArmCarrySpan([
        member({ ...span, knots: [2, 0.5] }),
        member({ ...span, knots: [0.5, 1.5] }),
      ])(span), { ...span, knots: [0.5, 1.5, 2] }, "every member's knots once, sorted");
  
    // 3. A hold handed over.
    assertDeepClose(prepareHumanArmCarrySpan([
        member({ start: 0, ready: 1, relax: 1.5, end: 2 }),
        member({ start: 0.5, ready: 1.2, relax: 2.5, end: 3 }),
      ])(span), { start: 0, ready: 1, relax: 2.5, end: 3 }, "the hull of the members' spans");
  });
});
