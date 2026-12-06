import { AutoMovieArchetypeLadder } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanLadderTreeClimb,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pin the support order and authored clock of a two-rung ladder access.
 *
 * Scenarios:
 * 1. The floor approach takes the rungs, then both rails before either foot
 *    arrives on the landing. Both feet remain on the landing at the end.
 * 2. Removing one of the material rails refuses the same transfer.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the supports, clock and rail refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the plan on a fixed ladder and finite landing.
 * @evidence contracts/development/testing.md#independent-expectations Derives the landing cues from the route's documented stance durations and checks that both rail contacts span the two arrivals.
 */
export async function test_motions_climbing_supported_course_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const ladder: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "ladder",
    AutoMovieArchetypeLadder.create({
      kind: "fixed",
      rungs: 5,
      spacing: 0.3,
      width: 0.41,
      rungDiameter: 0.03,
    }),
    { at: { x: 0, y: 0, z: 0.35 }, yaw: 180, fixed: true },
  );
  const loft: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "loft",
    {
      affordances: [
        testAffordance("edge", "surface", { x: 0, y: 0, z: 0 }, undefined, {
          width: 0.8,
          depth: 0.8,
        }),
      ],
    },
    { at: { x: 0, y: 0.9, z: 0.8 }, yaw: 0, fixed: true },
  );
  const params: AutoMovieMotionHumanLadderTreeClimb.ILadderAccess = {
    ladder: "ladder",
    rungs: 2,
    landing: { prop: "loft", point: "edge" },
    seconds: 12,
  };
  const plan: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess(
      motionActionContext(body, params, { props: [ladder, loft], tempo: 1.5 }),
    );

  const epsilon: number = 1e-8;
  // The floor settles for 0.3 s, then each of the 12 moves takes 0.65 s.
  // The two releases take 0.4 s each, and the landing settles for 0.3 s.
  const sourceSeconds: number = 0.3 + 12 * 0.65 + 2 * 0.4 + 0.3;
  const leftArrival: number = (0.3 + 11 * 0.65) / sourceSeconds;
  const rightArrival: number = (0.3 + 12 * 0.65) / sourceSeconds;
  assert.ok(nclose(plan.end, params.seconds, epsilon));
  assert.ok(nclose(cue("leftLanding"), leftArrival * plan.end, epsilon));
  assert.ok(nclose(cue("rightLanding"), rightArrival * plan.end, epsilon));
  assert.ok(nclose(cue("landing"), plan.end, epsilon));
  assert.equal(plan.ends?.kind, "standing");

  const grips: IAutoMovieMotionHumanPrepared["contacts"] = plan.contacts.filter(
    ({ kind }) => kind === "grip",
  );
  for (const side of ["left", "right"] as const) {
    assert.ok(grips.some(
      ({ part, support, end }) =>
        part === `${side}Hand` && support.kind === "prop" &&
        support.subject === "ladder" && /^rung[0-9]+:/.test(support.point ?? "") &&
        end < leftArrival,
    ));
    const rail: IAutoMovieMotionHumanPreparedContact | undefined = grips.find(
      ({ part, support, start, end }) =>
        part === `${side}Hand` && support.kind === "prop" &&
        support.subject === "ladder" && /Rail:/.test(support.point ?? "") &&
        start <= leftArrival && end + epsilon >= rightArrival,
    );
    assert.ok(rail, `${side} rail bears throughout the landing transfer`);
    assert.ok(rail.end < 1, `${side} hand releases before the end`);

    const arrival: number =
      (side === "left" ? leftArrival : rightArrival) - 0.65 / 3 / sourceSeconds;
    assert.ok(plan.contacts.some(
      ({ part, kind, support, start, end }) =>
        part === `${side}Foot` && kind === "plant" && support.kind === "prop" &&
        support.subject === "loft" && support.point === `edge:${side}` &&
        nclose(start, arrival, epsilon) && end === 1,
    ), `${side} foot arrives on the landing and holds`);
  }

  const oneRail: IAutoMovieMotionHumanProp = {
    ...ladder,
    affordances: (ladder.affordances ?? []).filter(
      ({ id }) => id !== "leftRail",
    ),
  };
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess(
        motionActionContext(body, params, {
          props: [oneRail, loft],
          tempo: 1.5,
        }),
      ),
  );
  assert.equal(refusal?.kind, "affordance");
  assert.equal(refusal?.axis, "landing.point");
  assert.match(refusal?.reason ?? "", /two fixed side rails/);

  /** Read the time of a stance cue on the authored clock. */
  function cue(name: string): number {
    const time: number | undefined = plan.events.find(
      (event) => event.name === name,
    )?.time;
    assert.ok(time !== undefined, name);
    return time;
  }
}
