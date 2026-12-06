import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins paired hand holds to distinct sites read from one pose per key.
 *
 * Scenarios:
 *
 * 1. Preparing both holds samples the partner once at each authored key.
 * 2. Each displayed palm stays on its matching partner palm during seeks.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared reads and displayed contact.
 * @evidence contracts/development/testing.md#behavioral-verification Counts calls to the partner fixture through public link preparation and samples both world-space contacts.
 * @evidence contracts/development/testing.md#independent-expectations Phase boundaries specify the expected reads. The separately placed partner fixes the two world-space palm points.
 */
export async function test_motions_authoring_meeting_link_two_hands(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const open: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    joints: {
      ...standing.entry.posture.joints,
      leftLowerArm: [65, 0, 0],
      rightLowerArm: [65, 0, 0],
    },
  };
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const hands = body.poseResolution.prepareBones(["leftHand", "rightHand"]);
  function palm(
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
  ): IAutoMovieVector3 {
    const bone = hands.map(
      display(posture),
    )[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    const region = body.surfaces.regions[side === "left"
      ? "palmLeft"
      : "palmRight"];
    return AutoMovieEngineRigidTransform.preparePoint(
      AutoMovieEngineRigidTransform.bone(bone),
    )(region.point);
  }
  function midpoint(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(palm(posture, "left"), palm(posture, "right")),
      0.5,
    );
  }
  const turned: IAutoMovieMotionHumanPosture = { ...open, yaw: open.yaw + 180 };
  const partner: IAutoMovieMotionHumanPosture = {
    ...turned,
    root: AutoMovieEngineVector3.add(
      turned.root,
      AutoMovieEngineVector3.subtract(midpoint(open), midpoint(turned)),
    ),
  };
  const reads: number[] = [];
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      offset: 2,
      posture: open,
      partners: [
        {
          subject: "partner",
          body,
          plan: {
            end: 4,
            events: [],
            contacts: [],
            posture(film: number): IAutoMovieMotionHumanPosture {
              reads.push(film);
              return partner;
            },
          },
        },
      ],
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "hold", length: 0.4, fixed: true },
      { name: "settle", length: 0.4, fixed: true },
    ],
  });
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanMeeting.link(
    context,
    {
      role: "lead",
      partner: "partner",
      phases,
      start: "hold",
      holds: [
        {
          kind: "bear",
          effector: { type: "hand", side: "left" },
          on: { type: "site", site: "palmRight" },
        },
        {
          kind: "bear",
          effector: { type: "hand", side: "right" },
          on: { type: "site", site: "palmLeft" },
        },
      ],
    },
  );
  const expectedReads: readonly number[] = [2, 2.4, 2.8];
  TestValidator.predicate("both hands share each prepared partner pose",
    reads.length === expectedReads.length &&
    reads.every((value, index): boolean => nclose(value, expectedReads[index]!, 1e-9)),
  );

  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [part],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const frames = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  const left: IAutoMovieVector3 = palm(partner, "right");
  const right: IAutoMovieVector3 = palm(partner, "left");
  for (const t of [0.6, 0, 0.2, phases.end, 0.6]) {
    const shown: IAutoMovieMotionHumanPosture = read(
      t,
      frames.map((frame) => frame(t)),
      undefined,
      context.entry.posture,
    );
    TestValidator.predicate(`both palms keep their own contact at ${t} s`,
      vclose(palm(shown, "left"), left, 1e-6) &&
      vclose(palm(shown, "right"), right, 1e-6),
    );
  }
}
