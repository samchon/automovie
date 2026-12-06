import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanWork,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A resting right palm reaches around a still partner from behind, stays on
 * the chest until release and returns through the same flank. A missing
 * partner and an unsupported clasp give typed input refusals.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the staged hold, withdrawal and refused inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Reach.wrap directly and samples the placed part through the public evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Places the partner's named chest site from its independent entry bones and compares it with the actor's displayed palm.
 */
export async function test_motions_authoring_reach_wrap(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const other: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
  const partner = motionActionContext(other, {}, { subject: "partner" });
  const context = motionActionContext(
    body,
    {},
    {
      offset: 3,
      at: { x: 0, y: 0, z: -0.28 },
      partners: [
        {
          subject: partner.subject,
          body: other,
          plan: {
            end: 10,
            events: [],
            contacts: [],
            posture: () => partner.entry.posture,
          },
        },
      ],
    },
  );
  const work: IAutoMovieMotionHumanWork[] = [];
  const samples: number[] = [];
  const measured: IAutoMovieMotionHumanActionContext = {
    ...context,
    work: (item): void => {
      work.push(item);
    },
    performer(subject): IAutoMovieMotionHumanPerformerReader {
      const read = context.performer(subject);
      return {
        ...read,
        prepareBones(requested) {
          const bones = read.prepareBones(requested);
          return (time): IAutoMovieResolvedBones => {
            samples.push(time);
            return bones(time);
          };
        },
      };
    },
  };
  const phases = AutoMovieMotionHumanPhases.sequence(measured, {
    phases: [
      { name: "advance", length: 1, fixed: true },
      { name: "embrace", length: 1, fixed: true },
      { name: "release", length: 1, fixed: true },
    ],
  });
  const props = {
    phases,
    time: "embrace",
    end: "release",
    sides: ["right"],
    partner: partner.subject,
  } as const satisfies IAutoMovieMotionHumanReach.IWrap<string>;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.wrap(
    measured,
    props,
  );
  TestValidator.equals(
    "entry, flank and contact are each fitted once",
    work.filter(({ command }) => command === "AutoMovieMotionHumanReach.wrap").length,
    3,
  );
  TestValidator.equals("arrival on the authored local clock", part.events, [
    { name: "embrace", time: 1 },
  ]);
  TestValidator.equals(
    "unloaded palm contact on the independent chest",
    part.contacts,
    [
      {
        part: "rightHand",
        region: "palmRight",
        kind: "bear",
        load: 0,
        start: 1 / 3,
        end: 2 / 3,
        support: {
          kind: "person",
          type: "region",
          subject: "partner",
          region: "chestRight",
        },
      },
    ],
  );
  const placed = AutoMovieMotionHumanAuthoring.prepare(measured, {
    phases,
    base: AutoMovieMotionHumanBase.entered(measured, { phases }),
    parts: [part],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, placed);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const palm = body.surfaces.sockets.palmRight;
  const demand = body.poseResolution.prepareBones([palm.bone, "rightLowerArm"]);
  const palmPoint = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    palm,
  );
  const chest = other.surfaces.regions.chestRight;
  const partnerBones = other.poseResolution.prepareBones([chest.bone]).map(
    partner.entry.pose,
  );
  const site = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(chest)(
    partnerBones[AutoMovieEngineBoneIndex[chest.bone]]!,
  );
  const previousFitCount: number = work.length;
  const previousReadCount: number = samples.length;
  const start = demand.map(context.entry.pose);
  const at = (time: number): IAutoMovieResolvedBones => demand.map(
    display(read(time, [], undefined, context.entry.posture)),
  );
  for (const time of [1.75, 1, 1.25, 2, 1]) {
    const bones = at(time);
    const gap = AutoMovieEngineVector3.distance(
      palmPoint(bones[AutoMovieEngineBoneIndex[palm.bone]]!),
      site,
    );
    TestValidator.predicate(
      `displayed palm remains on the chest at ${time} s (${gap} m)`,
      gap <= AutoMovieEngineFilmTolerance.SITE,
    );
    TestValidator.predicate(
      `the right forearm leads around the right flank at ${time} s`,
      bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition.x < site.x,
    );
  }
  const flank = at(0.5)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const withdrawal = at(2.5)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  TestValidator.predicate(
    "withdrawal retraces the flank",
    nclose(AutoMovieEngineVector3.distance(flank, withdrawal), 0),
  );
  const returned = at(3 - 1e-6);
  TestValidator.predicate("the wrist returns to its displayed entry", AutoMovieEngineVector3.distance(
    start[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
    returned[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
  ) <= AutoMovieEngineFilmTolerance.SITE);
  TestValidator.equals(
    "replay repeats no fits or partner reads",
    [work.length, samples.length],
    [previousFitCount, previousReadCount],
  );
  TestValidator.predicate(
    "the independently placed partner is read in film seconds",
    samples.includes(4) && samples.every((time) => time >= 3),
  );

  const missing = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.wrap(measured, { ...props, partner: "missing" }),
  );
  TestValidator.equals(
    "missing partner",
    { kind: missing?.kind, axis: missing?.axis },
    { kind: "participant", axis: "partner" },
  );
  const clasp = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.wrap(measured, { ...props, hands: "clasp" }),
  );
  TestValidator.equals(
    "unsupported clasp",
    { kind: clasp?.kind, axis: clasp?.axis },
    { kind: "parameter", axis: "hands" },
  );
}
