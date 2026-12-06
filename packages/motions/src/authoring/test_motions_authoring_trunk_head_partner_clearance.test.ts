import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTrunk,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * Check head contact and clearance against the partner's displayed skull.
 *
 * Scenarios:
 *
 * 1. Two stationary partners have coincident foreheads. The actor's trunk
 *    and head joints are locked. The point's miss is zero, and the head
 *    shapes occupy the same volume. The contact is refused on its overlap.
 * 2. A goal frozen at a delayed opening remains reachable when the heads
 *    coincide at contact. Clearance reads the later skull and refuses it.
 * 3. A live target with a clear skull shares one displayed head read at each
 *    hold key. Reading the prepared part out of order needs no partner reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes the frozen goal time, actual clearance time and sampled part.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public Trunk.head command with a counted partner reader, then reads the prepared part through the evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Identical bodies with the same posture have coincident colliders. Sliding the partner along its forehead normal and applying the opposite goal offset preserves the point while separating the colliders.
 */
export async function test_motions_authoring_trunk_head_partner_clearance(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const bounds: IAutoMovieMotionHumanLimits.IRange = { minimum: 0, maximum: 0 };
  const locked: IAutoMovieMotionHumanLimits.IJoint = {
    flexion: bounds,
    abduction: bounds,
    twist: bounds,
  };
  const rigid = AutoMovieMotionHumanBody.narrow(body, {
    spine: locked,
    chest: locked,
    upperChest: locked,
    neck: locked,
    head: locked,
  });
  const initial = motionActionContext(body, {}).entry.posture;
  const rest: readonly [number, number, number] = [0, 0, 0];
  const posture: IAutoMovieMotionHumanPosture = {
    ...initial,
    joints: {
      ...initial.joints,
      spine: rest,
      chest: rest,
      upperChest: rest,
      neck: rest,
      head: rest,
    },
  };
  const context = motionActionContext(
    rigid,
    {},
    {
      posture,
      partners: [
        {
          subject: "partner",
          body: rigid,
          plan: { end: 2, events: [], contacts: [], posture: () => posture },
        },
      ],
    },
  );
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.4,
    hold: 0.4,
    release: 0.4,
  });
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanTrunk.head(context, {
      phases,
      start: "start",
      time: "contact",
      holdEnd: "release",
      end: "end",
      goal: {
        effector: { type: "head", point: "forehead" },
        target: { type: "site", entity: "partner", site: "forehead" },
        align: "contact",
      },
    }),
  );
  TestValidator.predicate(
    "the exact forehead point is refused on the head-pair overlap",
    refused?.kind === "reach" &&
      refused.axis === "goal.target" &&
      typeof refused.value === "number" &&
      refused.value > AutoMovieEngineFilmTolerance.SELF &&
      refused.message.includes("the head colliders still overlap"),
  );

  const filmOffset: number = 1.5;
  const delay: number = 0.125;
  const separation: number = 0.5;
  const forehead = rigid.surfaces.regions.forehead;
  const bone = rigid.poseResolution
    .prepareBones([forehead.bone])
    .map(context.entry.pose)[AutoMovieEngineBoneIndex[forehead.bone]]!;
  const { normal } =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      forehead,
    )(bone);
  const apart: IAutoMovieMotionHumanPosture = {
    ...posture,
    root: AutoMovieEngineVector3.addScaled(
      posture.root,
      AutoMovieEngineVector3.normalize(normal),
      separation,
    ),
  };
  const reads: number[] = [];
  const bindings: string[] = [];
  const demands: (readonly AutoMovieHumanoidBone[] | undefined)[] = [];
  function setup(
    partnerAt: (film: number) => IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanActionContext {
    const base = motionActionContext(
      rigid,
      {},
      {
        offset: filmOffset,
        posture,
        partners: [
          {
            subject: "partner",
            body: rigid,
            plan: {
              end: 4,
              events: [],
              contacts: [],
              posture: (film: number): IAutoMovieMotionHumanPosture => {
                reads.push(film);
                return partnerAt(film);
              },
            },
          },
        ],
      },
    );
    return {
      ...base,
      performer(subject: string): IAutoMovieMotionHumanPerformerReader {
        bindings.push(subject);
        const partner: IAutoMovieMotionHumanPerformerReader =
          base.performer(subject);
        return {
          ...partner,
          prepareBones(
            requested?: readonly AutoMovieHumanoidBone[],
          ): (film: number) => IAutoMovieResolvedBones {
            demands.push(requested);
            return partner.prepareBones(requested);
          },
        };
      },
    };
  }
  const liveContext = setup(() => apart);
  const hold = AutoMovieMotionHumanPhases.of(liveContext, {
    approach: 0.4,
    hold: 0.55,
    release: 0.4,
  });
  const contact: number = hold.time("contact");
  const release: number = hold.time("release");
  const window = {
    phases: hold,
    start: "start",
    time: "contact",
    holdEnd: "release",
    end: "end",
  } as const;
  const goal = {
    effector: { type: "head", point: "forehead" },
    target: { type: "site", entity: "partner", site: "forehead" },
    offset: {
      position: { x: 0, y: -separation, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    delay,
  } as const;
  const frozen = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanTrunk.head(
      setup((film: number) => film < filmOffset ? apart : posture),
      { ...window, goal: { ...goal, track: "frozen" } },
    ),
  );
  TestValidator.predicate(
    "the delayed frozen target still refuses the actual overlapping heads",
    frozen?.message.includes("the head colliders still overlap") === true &&
      reads.length === 2 &&
      nclose(reads[0]!, filmOffset - delay, 1e-9) &&
      nclose(reads[1]!, filmOffset + contact, 1e-9),
  );
  reads.length = 0;
  bindings.length = 0;
  demands.length = 0;
  const part = AutoMovieMotionHumanTrunk.head(liveContext, { ...window, goal });
  const motion = AutoMovieMotionHumanAuthoring.prepare(liveContext, {
    phases: hold,
    base: preparedMotion.part(),
    parts: [part],
  });
  const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(rigid, motion);
  for (const seconds of [release, contact, (contact + release) / 2, contact])
    evaluate(seconds, [], undefined, posture);
  TestValidator.equals(
    "one partner binding, one skull demand and seven displayed reads",
    { bindings, demands, readCount: reads.length },
    { bindings: ["partner"], demands: [["head"]], readCount: 7 },
  );
  TestValidator.predicate(
    "one displayed skull at each of the seven exact hold keys",
    reads.length === 7 &&
      reads.every(
        (film: number, i: number): boolean =>
          nclose(film, filmOffset + contact + (i * (release - contact)) / 6, 1e-9),
      ),
  );
}
