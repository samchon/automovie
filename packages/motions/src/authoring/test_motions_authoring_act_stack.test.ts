import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedCurve } from "../../../../tooling/test-runner/src/support/motions/preparedCurve";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * Prepared parts compose in order within each evaluation stage.
 *
 * Scenarios:
 *
 * 1. A half-weight replacement blends the base neck angle from 20 to 25
 *    degrees. A later addition of ten yields 35. Reversing replacement
 *    and addition changes the result. Distinct joint tracks commute.
 * 2. A partial-duration driven leg splits its plant. A grip moving with its
 *    arm and a seat contact remain whole. The input contacts remain intact.
 * 3. Phase events and distinct base events retain their order and seconds.
 *    A base event may be decisive, and an explicit arm yield is preserved.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name stage order, weighting, list order, commutation, channel masking, preparation and the channel claims.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts from probe primitives and modifiers and reads their plans' postures, preparation calls and channels.
 * @evidence contracts/development/testing.md#independent-expectations Each expected angle is the probes' arithmetic combined by the influence weights by hand: 1 on a plateau, the peak where it is lower, 0 outside the window.
 */
export async function test_motions_authoring_act_stack(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "act", length: 2, fixed: true }],
  });
  function joint(bone: AutoMovieHumanoidBone, angle: number, blend: "replace" | "add", weight = 1) {
    return preparedMotion.part({
      tracks: [
        {
          type: "joint",
          bone,
          blend,
          start: 0,
          end: 2,
          angles: preparedCurve.held(angle, 0, 0),
          weight: preparedCurve.held(weight),
        },
      ],
    });
  }
  const base = joint("neck", 20, "replace");
  const replace = joint("neck", 30, "replace", 0.5);
  const add = joint("neck", 10, "add");
  const elbow = joint("leftLowerArm", 15, "replace");
  function sample(parts: IAutoMovieMotionHumanPreparedPart[]) {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts,
    });
    return AutoMovieMotionHumanEvaluator.prepareRead(body, motion)(1, []);
  }
  const neck = (parts: IAutoMovieMotionHumanPreparedPart[]) => sample(
    parts,
  ).joints.neck![0];
  TestValidator.predicate(
    "same-joint tracks retain their list order",
    nclose(neck([replace, add]), 35, 1e-9) && nclose(neck([add, replace]), 30, 1e-9),
  );
  const left = sample([replace, elbow]);
  const right = sample([elbow, replace]);
  TestValidator.predicate(
    "disjoint joint layers commute",
    nclose(left.joints.neck![0], 25) && nclose(right.joints.neck![0], 25) &&
      nclose(left.joints.leftLowerArm![0], 15) && nclose(right.joints.leftLowerArm![0], 15),
  );
  const plant: IAutoMovieMotionHumanPreparedContact = {
    part: "leftFoot",
    kind: "plant",
    start: 0,
    end: 1,
    support: { kind: "ground" },
  };
  const seat: IAutoMovieMotionHumanPreparedContact = {
    part: "seat",
    kind: "seat",
    start: 0,
    end: 1,
    support: { kind: "ground" },
  };
  const grip: IAutoMovieMotionHumanPreparedContact = {
    part: "leftHand",
    kind: "grip",
    start: 0,
    end: 1,
    support: { kind: "prop", subject: "cup" },
  };
  const contacts = [plant, seat, grip];
  const travelling = preparedMotion.part({
    contacts,
    events: [
      { name: "act", time: 0 },
      { name: "leftHeelStrike1", time: 1 },
    ],
  });
  const snapshot = JSON.stringify(travelling);
  const driven = preparedMotion.part({
    tracks: [
      {
        type: "posture",
        name: "lift",
        slot: 0,
        over: true,
        start: 0.5,
        end: 1,
        channels: ["leftLeg", "leftArm"],
        driven: ["leftLeg", "leftArm"],
        read: () => context.entry.posture,
      },
    ],
  });
  const composed = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: travelling,
    parts: [driven],
    yields: ["leftArm"],
    decisive: "leftHeelStrike1",
  });
  TestValidator.equals(
    "the planted foot is released only while driven",
    composed.contacts,
    [{ ...plant, end: 0.25 }, { ...plant, start: 0.5 }, seat, grip],
  );
  TestValidator.equals(
    "preparation preserves the base",
    JSON.stringify(travelling),
    snapshot,
  );
  TestValidator.equals(
    "the phase event and base heel strike occur once each",
    composed.events,
    [
      { name: "act", time: 0 },
      { name: "leftHeelStrike1", time: 1 },
    ],
  );
  TestValidator.equals(
    "the base event is decisive",
    composed.decisive,
    "leftHeelStrike1",
  );
  TestValidator.equals("the explicit yield is retained", composed.yields, [
    "leftArm",
  ]);
  TestValidator.predicate(
    "a motion without a yield leaves it absent",
    AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts: [] }).yields === undefined,
  );
}
