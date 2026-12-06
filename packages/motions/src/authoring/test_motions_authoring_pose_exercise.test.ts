import { AutoMovieArchetypeDumbbell } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";

/**
 * Check keyed exercise playback with fixed support or a held load.
 *
 * Scenarios:
 * 1. A keyed push-up keeps both palms and toes at their staged stations.
 * 2. A keyed curl preserves the wrist-relative dumbbell and its finger closure.
 */
export async function test_motions_authoring_pose_exercise(): Promise<void> {
  await checkSupportedPushUp();
  await checkHeldDumbbellCurl();
}

/**
 * A shallow keyed push-up keeps its staged palm and toe stations.
 *
 * Scenarios:
 *
 * 1. The elbows bend at the bottom and both palms and toes remain within
 *    the site bound at the keys and two interior samples.
 * 2. All four contact windows bear throughout the repetition.
 * 3. Repeating the bottom instant refuses the second key.
 *
 */
async function checkSupportedPushUp(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(
    body,
    {},
  ).entry.posture;
  const top: IAutoMovieMotionHumanExerciseKey.IKey = {
    ...UPRIGHT,
    pitch: 68,
    joints: {
      leftUpperArm: [68, 5, 0],
      rightUpperArm: [68, 5, 0],
      leftLowerArm: [5, 0, 0],
      rightLowerArm: [5, 0, 0],
      leftHand: [-90, 0, 0],
      rightHand: [-90, 0, 0],
      leftToes: [70, 0, 0],
      rightToes: [70, 0, 0],
    },
  };
  const bottom: IAutoMovieMotionHumanExerciseKey.IKey = {
    ...top,
    joints: {
      ...top.joints,
      leftUpperArm: [62, 5, 0],
      rightUpperArm: [62, 5, 0],
      leftLowerArm: [17, 0, 0],
      rightLowerArm: [17, 0, 0],
    },
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      supports: [],
      posture: {
        ...standing,
        root: { ...standing.root, y: 1 },
        pitch: top.pitch,
        joints: top.joints,
        limbs: {},
      },
    },
  );
  const phases: IAutoMovieMotionHumanPhases<PushUpInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lower", length: 1, fixed: true },
        { name: "bottom", length: 1, fixed: true },
      ],
    });
  const { regions, sockets }: IAutoMovieHumanoidSurfaces.ISurfaces = body.surfaces;
  const sites: readonly IStation[] = [
    { frame: regions.palmLeft, effector: { type: "hand", side: "left" } },
    { frame: regions.palmRight, effector: { type: "hand", side: "right" } },
    {
      frame: sockets.toeLeft,
      effector: { type: "foot", side: "left", point: "toe" },
    },
    {
      frame: sockets.toeRight,
      effector: { type: "foot", side: "right", point: "toe" },
    },
  ];
  const entry: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    context.entry.pose,
  );
  const stations = sites.map(({ frame, effector }: IStation) => {
    const pointAt = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      frame,
    );
    const slot: number = AutoMovieEngineBoneIndex[frame.bone];
    const { point, normal } = pointAt(entry[slot]!);
    const target: IAutoMovieMotionFrameTargetWorld = {
      type: "world",
      transform: {
        position: point,
        rotation: AutoMovieEngineMath.rotationBetween(
          UP,
          AutoMovieEngineVector3.scale(normal, -1),
        ),
      },
    };
    return {
      contact: { effector, target },
      point,
      read: (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => pointAt(bones[slot]!).point,
    };
  });
  const keys: readonly IAutoMovieMotionHumanBase.ISupportKey<PushUpInstant>[] = [
    { time: "start", posture: top },
    { time: "bottom", posture: bottom, stop: true },
    { time: "end", posture: top },
  ];
  const support = {
    contacts: stations.map(({ contact }) => contact),
    balance: "free",
    ends: "leaning",
  } as const;
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.exercise(
    context,
    {
      phases,
      keys,
      support,
    },
  );
  const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base,
      parts: [],
    },
  );
  TestValidator.equals("two bearing palms and two planted toes", plan.contacts.map((contact) =>
    [contact.part, contact.kind, contact.socket]), [
    ["leftHand", "bear", undefined],
    ["rightHand", "bear", undefined],
    ["leftFoot", "plant", "toe"],
    ["rightFoot", "plant", "toe"],
  ]);
  TestValidator.predicate(
    "all stations bear throughout the repetition",
    plan.contacts.every(({ start, end }) => nclose(start, 0) && nclose(end, 1)),
  );

  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  for (const time of [1, 0.5, 1.5, 0, 1]) {
    const pose: IAutoMoviePose = display(
      read(time, [], undefined, context.entry.posture),
    );
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
    for (const station of stations)
      TestValidator.predicate(`${station.contact.effector.type} station at ${time}s`,
        AutoMovieEngineVector3.distance(station.read(bones), station.point) <=
          AutoMovieEngineFilmTolerance.SITE);
  }
  const flexion = (time: number): number =>
    read(
      time,
      [],
      ["rightArm"],
      context.entry.posture,
    ).joints.rightLowerArm![0];
  TestValidator.predicate(
    "the bottom bends the elbow before it extends again",
    flexion(1) > flexion(0) + 3 && flexion(1) > flexion(1.9) + 3,
  );
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanPose.exercise(context, {
      phases,
      keys: [keys[1]!, keys[1]!],
      support,
    }),
  );
  TestValidator.equals(
    "two keys at one instant",
    [refusal?.kind, refusal?.axis],
    ["parameter", "keys[1].time"],
  );
}

/**
 * A keyed curl moves its initial dumbbell in the same hand-relative frame.
 *
 * Scenarios:
 *
 * 1. The elbow flexes through a named stop while the held dumbbell moves.
 * 2. The wrist-relative prop frame and finger closure replay across the curl.
 * 3. A load absent from the named hand refuses on the prop.
 *
 */
async function checkHeldDumbbellCurl(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const subject: string = "lifter";
  const prop: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "dumbbell",
      AutoMovieArchetypeDumbbell.create({}),
      { at: ZERO, yaw: 0 },
    ),
    held: { subject, side: "right", site: "grip" },
  };
  const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "keyed-curl",
    performers: [{ subject, body, at: ZERO, yaw: 0, proficiency: { type: "level", level: "trained" } }],
    props: [prop],
    composition: AutoMovieMotionHumanChain.subject(subject).play({
      name: "keyedCurl",
      params: {},
      template: (context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => {
        const phases = curlPhases(context);
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: AutoMovieMotionHumanPose.exercise(context, {
            phases,
            keys: CURL,
            load: { prop: prop.subject },
          }),
          parts: [],
        });
      },
    }).node,
  });
  const motion: IAutoMovieMotionHumanPrepared = performance.segments(
    subject,
  )[0]!.motion;
  TestValidator.equals(
    "the exercise publishes its load's custody",
    motion.holds.map(({ side, prop }) => [side, prop]),
    [["right", prop.subject]],
  );
  TestValidator.predicate("the grip spans the whole exercise", motion.contacts.some(
    ({ part, kind, support, start, end }) =>
      part === "rightHand" && kind === "grip" && support.kind === "prop" &&
      support.subject === prop.subject && nclose(start, 0) && nclose(end, 1),
  ));
  const bonesAt: (time: number) => IAutoMovieResolvedBones = performance.bones(
    subject,
  );
  const poseAt: (time: number) => IAutoMoviePose = performance.pose(subject);
  const propAt: (time: number) => IAutoMovieRigidTransform = performance.prop(
    prop.subject,
  );
  const relative = (time: number): IAutoMovieRigidTransform => {
    const wrist: IAutoMovieResolvedBone = bonesAt(
      time,
    )[AutoMovieEngineBoneIndex.rightHand]!;
    return AutoMovieEngineRigidTransform.prepareRelative({
      position: wrist.worldPosition,
      rotation: wrist.worldRotation,
    })(propAt(time));
  };
  const flexion = (pose: IAutoMoviePose): number =>
    pose.joints.find(({ bone }) => bone === "rightLowerArm")!.flexion ?? 0;
  const finger = (pose: IAutoMoviePose): number =>
    pose.joints.find(({ bone }) => bone === "rightIndexProximal")!.flexion ?? 0;
  const initial: IAutoMovieRigidTransform = relative(0.2);
  const initiallyClosed: number = finger(poseAt(0.2));
  TestValidator.predicate("the authored middle flexion stops",
    nclose(flexion(poseAt(1)), 50, 1e-6) &&
      nclose(flexion(poseAt(0.999)), 50, 1e-3) &&
      nclose(flexion(poseAt(1.001)), 50, 1e-3));
  TestValidator.predicate(
    "the dumbbell moves with the curl",
    AutoMovieEngineVector3.distance(propAt(0.2).position, propAt(1.8).position) > 0.05,
  );
  for (const time of [1.8, 0.6, 1.8]) {
    const frame: IAutoMovieRigidTransform = relative(time);
    TestValidator.predicate(`dumbbell attachment at ${time}s`,
      vclose(frame.position, initial.position, 1e-6) &&
      qclose(frame.rotation, initial.rotation, 1e-9));
    TestValidator.predicate(
      `finger closure at ${time}s`,
      nclose(finger(poseAt(time)), initiallyClosed, 1e-6),
    );
  }
  TestValidator.predicate(
    "the curl keeps the closed digit instead of its keyed zero",
    initiallyClosed > 1,
  );

  const empty: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanPose.exercise(empty, {
      phases: curlPhases(empty),
      keys: CURL,
      load: { prop: prop.subject, hand: "left" },
    }),
  );
  TestValidator.equals(
    "a load must already be held",
    [refusal?.kind, refusal?.axis],
    ["affordance", "prop"],
  );
}

interface IStation {
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  effector: IAutoMovieMotionHumanBase.ISupportEffector;
}

type PushUpInstant = "start" | "lower" | "bottom" | "end";
type CurlInstant = "start" | "curl" | "middle" | "end";

function curlPhases(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPhases<CurlInstant> {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "curl", length: 1, fixed: true },
      { name: "middle", length: 1, fixed: true },
    ],
  });
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const UPRIGHT: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: {},
};
const CURL: readonly IAutoMovieMotionHumanBase.ISupportKey<CurlInstant>[] = [
  {
    time: "start",
    posture: {
      ...UPRIGHT,
      joints: { rightLowerArm: [20, 0, 0], rightIndexProximal: [0, 0, 0] },
    },
  },
  {
    time: "middle",
    stop: true,
    posture: {
      ...UPRIGHT,
      joints: { rightLowerArm: [50, 0, 0], rightIndexProximal: [0, 0, 0] },
    },
  },
  {
    time: "end",
    posture: {
      ...UPRIGHT,
      joints: { rightLowerArm: [80, 0, 0], rightIndexProximal: [0, 0, 0] },
    },
  },
];
