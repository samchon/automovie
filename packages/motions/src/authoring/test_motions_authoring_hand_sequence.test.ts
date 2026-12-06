import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Read keyed digit contacts, joint motion and refusal through `Hand.sequence`.
 *
 * Scenarios:
 *
 * 1. A left fingertip holds its keyed point while a different finger moves.
 * 2. Stop keys give the midpoint angle of a minimum-jerk arc and the return
 *    restores the entry angles. Cross-digit capsule cores stay a sum of
 *    radii apart at the keys and interior reads in either sampling order.
 * 3. Duplicate digits, a missing held prop and an unreachable point refuse.
 */
export async function test_motions_authoring_hand_sequence(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture: REST },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "prepare", length: 0.4, fixed: true },
      { name: "touch", length: 0.4, fixed: true },
      { name: "move", length: 0.4, fixed: true },
      { name: "returned", length: 0.4, fixed: true },
    ],
  });
  const tip: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOfPose> =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "left", "indexTip");
  const entry: IAutoMovieMotionHumanHand.IFrame = tip(context.entry.pose);
  const target: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: {
      position: entry.point,
      rotation: AutoMovieEngineMath.rotationBetween(
        UP,
        AutoMovieEngineVector3.scale(entry.normal, -1),
      ),
    },
  };
  const touch = { type: "contact", digit: "indexTip", target } as const;
  const pose = { type: "pose", digit: "middle", flexion: [8, 4, 2] } as const;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.sequence(
    context,
    {
      phases,
      side: "left",
      back: "returned",
      keys: [
        { time: "touch", digits: [touch], stop: true, event: "touched" },
        { time: "move", digits: [pose], stop: true },
      ],
    },
  );
  TestValidator.predicate("contact and event retain the authored clocks",
    part.events.length === 1 && part.events[0]!.name === "touched" &&
    nclose(part.events[0]!.time, 0.4, 1e-12) &&
    part.contacts.length === 1 && part.contacts[0]!.region === "indexTipLeft" &&
    nclose(part.contacts[0]!.start, 0.25, 1e-12) && nclose(part.contacts[0]!.end, 0.5, 1e-12),
  );
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    },
  );
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const clear: (pose: IAutoMoviePose) => number = prepareCapsuleClearance(body);
  for (const [time, flexion] of [
    [1.2, 0],
    [0.8, 8],
    [0.6, 4],
    [0.4, 0],
    [0.6, 4],
  ] as const) {
    const posture: IAutoMovieMotionHumanPosture = read(
      time,
      [],
      undefined,
      REST,
    );
    const shown: IAutoMoviePose = display(posture);
    TestValidator.predicate(
      `tip matches its target and digits clear at ${time} s`,
      vclose(tip(shown).point, entry.point, 1e-6) && clear(shown) >= -1e-6,
    );
    TestValidator.predicate(
      `middle finger's key or minimum-jerk midpoint at ${time} s`,
      nclose(posture.joints.leftMiddleProximal![0], flexion, 1e-7),
    );
  }

  TestValidator.equals(
    "a second spelling of the same digit refuses",
    refusal((): unknown =>
      AutoMovieMotionHumanHand.sequence(context, {
        phases,
        side: "left",
        keys: [
          { time: "touch", digits: [touch, { ...touch, digit: "indexPad" }] },
        ],
      }),
    ),
    ["parameter", "keys[0].digits[1]"],
  );
  TestValidator.equals(
    "a prop requires custody before the sequence",
    refusal((): unknown =>
      AutoMovieMotionHumanHand.sequence(context, {
        phases,
        side: "left",
        prop: "phone",
        keys: [{ time: "touch", digits: [touch] }],
      }),
    ),
    ["affordance", "prop"],
  );
  TestValidator.equals(
    "a point a metre outside the hand's reach refuses",
    refusal((): unknown =>
      AutoMovieMotionHumanHand.sequence(context, {
        phases,
        side: "left",
        keys: [
          {
            time: "touch",
            digits: [
              {
                ...touch,
                target: {
                  ...target,
                  transform: {
                    ...target.transform,
                    position: { ...entry.point, x: entry.point.x + 1 },
                  },
                },
              },
            ],
          },
        ],
      }),
    ),
    ["reach", "keys[0].digits[0]"],
  );
}

/** Capsule clearance measured independently as axis distance less both radii. */
function prepareCapsuleClearance(body: IAutoMovieMotionHumanBody): (pose: IAutoMoviePose) => number {
  const capsules: ICapsule[] = [];
  for (const segment of body.colliders.segments) {
    const digit: string | undefined = /^left(Thumb|Index|Middle|Ring|Little)/.exec(
      segment.bone,
    )?.[1];
    if (digit === undefined) continue;
    for (const shape of segment.shapes) {
      if (shape.kind !== "capsule") continue;
      const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose({
        position: segment.offset,
        rotation: segment.rotation,
      })(shape.transform);
      const point: (local: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
        frame,
      );
      capsules.push({
        bone: segment.bone as AutoMovieHumanoidBone,
        digit,
        radius: shape.radius,
        from: point({ x: 0, y: -shape.halfLength, z: 0 }),
        to: point({ x: 0, y: shape.halfLength, z: 0 }),
      });
    }
  }
  TestValidator.predicate(
    "the fixture contains multiple digit capsule chains",
    capsules.length > 3,
  );
  const bones = body.poseResolution.prepareBones(
    capsules.map((part: ICapsule): AutoMovieHumanoidBone => part.bone),
  );
  return (pose: IAutoMoviePose): number => {
    const frames: IAutoMovieResolvedBones = bones.map(pose);
    const axes: readonly ICapsule[] = capsules.map((part: ICapsule): ICapsule => {
      const frame: IAutoMovieResolvedBone = frames[AutoMovieEngineBoneIndex[part.bone]]!;
      const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint({
        position: frame.worldPosition, rotation: frame.worldRotation,
      });
      return { ...part, from: place(part.from), to: place(part.to) };
    });
    let nearest: number = Infinity;
    for (const [i, a] of axes.entries())
      for (const b of axes.slice(i + 1))
        if (a.digit !== b.digit)
          nearest = Math.min(nearest, AutoMovieEngineMath.segmentSegmentDistance(a.from, a.to, b.from, b.to) - a.radius - b.radius);
    return nearest;
  };
}

function refusal(call: () => unknown): readonly [string, string] | null {
  const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    call,
  );
  return error === null ? null : [error.kind, error.axis];
}

interface ICapsule {
  bone: AutoMovieHumanoidBone;
  digit: string;
  radius: number;
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const REST: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};
