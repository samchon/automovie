import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTrunk,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Reach for a forehead hold with or without height recourse.
 *
 * Scenarios:
 *
 * 1. A reference neck bend gives a goal within reach of the spine and neck
 *    alone. The original goal 6 cm ahead and 3 cm below entry also stays
 *    joint-only when lowering is available.
 * 2. With the trunk and head joints locked, a goal 6 cm directly below the
 *    forehead needs 6 cm of lowering over the two planted feet.
 * 3. Both ends return to entry. Forward, reverse and shuffled reads agree.
 * 4. A metre-distant goal is refused on reach and a hand goal on effector.
 * 5. The joint-only part needs no root track and reports contact.point.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the reach, the untouched legs, the ramp, the sampling order, the refusals and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the part through the owner and reads its primitive's postures by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations Locked joints leave a 60 mm vertical translation as the only way to reach the lower goal. Measures the displayed forehead, root drop and each ankle separately against the contact tolerance, and compares complete postures across read orders.
 */
export async function test_motions_authoring_trunk_head(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const tolerance: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "contact.point",
  }).value;

  const legs: readonly AutoMovieHumanoidBone[] = [
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ];
  const region = body.surfaces.regions.forehead;
  const demand = body.poseResolution.prepareBones([region.bone, ...legs]);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const standing = demand.map(display(entry));
  function bonesStay(
    posture: IAutoMovieMotionHumanPosture,
    locked: readonly AutoMovieHumanoidBone[],
  ): boolean {
    const placed = demand.map(display(posture));
    return locked.every((bone) => {
      const i = AutoMovieEngineBoneIndex[bone];
      return vclose(
        placed[i]!.worldPosition,
        standing[i]!.worldPosition,
        tolerance,
      );
    });
  }
  function foreheadOn(bones: IAutoMovieResolvedBones): IAutoMovieVector3 {
    const bone = bones[AutoMovieEngineBoneIndex[region.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, region.point),
    );
  }
  function forehead(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return foreheadOn(demand.map(display(posture)));
  }
  function goal(
    point: IAutoMovieVector3,
    effector: IAutoMovieMotionHumanEffectorGoal["effector"] = {
      type: "head",
      point: "forehead",
    },
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector,
      target: {
        type: "world",
        transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    };
  }
  function build(
    g: IAutoMovieMotionHumanEffectorGoal,
    recourse?: IAutoMovieMotionHumanTrunk.IHead["recourse"],
    placement: IAutoMovieMotionHumanActionContext = context,
  ): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanTrunk.head(placement, {
      phases,
      goal: g,
      start: "start",
      time: "contact",
      holdEnd: "release",
      end: "end",
      ...(recourse === undefined ? {} : { recourse }),
    });
  }

  function prepareRead(
    part: IAutoMovieMotionHumanPreparedPart,
    placement: IAutoMovieMotionHumanActionContext = context,
  ): (time: number) => IAutoMovieMotionHumanPosture {
    const motion = AutoMovieMotionHumanAuthoring.prepare(placement, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
    const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(
      placement.body,
      motion,
    );
    return (time: number): IAutoMovieMotionHumanPosture =>
      evaluate(time, [], undefined, placement.entry.posture);
  }

  const start = forehead(entry);
  const [flexion, abduction, twist] = entry.joints.neck ?? [0, 0, 0];
  const target = forehead({
    ...entry,
    joints: { ...entry.joints, neck: [flexion + 5, abduction, twist] },
  });
  const part = build(goal(target));
  const read = prepareRead(part);
  const hold = (phases.time("contact") + phases.time("release")) / 2;
  const held = read(hold);
  TestValidator.predicate(
    "joint-only placement reaches the reference forehead",
    AutoMovieEngineVector3.distance(forehead(held), target) <= tolerance,
  );

  TestValidator.predicate(
    "the root and legs stay at entry",
    vclose(held.root, entry.root) &&
      nclose(held.yaw, entry.yaw) &&
      nclose(held.pitch, entry.pitch) &&
      nclose(held.roll, entry.roll) &&
      bonesStay(held, legs),
  );

  const zero: IAutoMovieMotionHumanLimits.IRange = { minimum: 0, maximum: 0 };
  const locked: IAutoMovieMotionHumanLimits.IJoint = {
    flexion: zero,
    abduction: zero,
    twist: zero,
  };
  const rigid = AutoMovieMotionHumanBody.narrow(body, {
    spine: locked,
    chest: locked,
    neck: locked,
    head: locked,
  });
  const flat: readonly [number, number, number] = [0, 0, 0];
  const crouchContext: IAutoMovieMotionHumanActionContext = motionActionContext(
    rigid,
    {},
    {
      posture: {
        ...entry,
        joints: {
          ...entry.joints,
          spine: flat,
          chest: flat,
          neck: flat,
          head: flat,
        },
      },
    },
  );
  const entering: IAutoMovieResolvedBones = demand.map(
    crouchContext.entry.pose,
  );
  const depth: number = 0.06;
  const below: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    foreheadOn(entering),
    { x: 0, y: -depth, z: 0 },
  );
  const lowerGoal: IAutoMovieMotionHumanEffectorGoal = goal(below);
  const standingMiss = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    build(lowerGoal, undefined, crouchContext),
  );
  TestValidator.predicate(
    `the locked chain misses by the goal's 60 mm drop (${standingMiss?.value} m)`,
    standingMiss?.kind === "reach" &&
      standingMiss.axis === "goal.target" &&
      typeof standingMiss.value === "number" &&
      nclose(standingMiss.value, depth, tolerance),
  );

  const lowered = prepareRead(
    build(lowerGoal, ["lower"], crouchContext),
    crouchContext,
  )(hold);
  const displayLowered = AutoMovieMotionHumanPosture.prepareDisplay(rigid);
  const heldBones: IAutoMovieResolvedBones = demand.map(
    displayLowered(lowered),
  );
  const miss: number = AutoMovieEngineVector3.distance(
    foreheadOn(heldBones),
    below,
  );
  TestValidator.predicate(
    `the displayed forehead reaches the lower goal (miss ${miss} m)`,
    miss <= tolerance,
  );
  const drop: number = crouchContext.entry.posture.root.y - lowered.root.y;
  TestValidator.predicate(
    `the root lowers by the target drop (measured ${drop} m)`,
    nclose(drop, depth, tolerance),
  );
  for (const foot of ["leftFoot", "rightFoot"] as const) {
    const index: number = AutoMovieEngineBoneIndex[foot];
    const shift: number = AutoMovieEngineVector3.distance(
      entering[index]!.worldPosition,
      heldBones[index]!.worldPosition,
    );
    TestValidator.predicate(
      `the displayed ${foot} ankle stays planted (shift ${shift} m)`,
      shift <= tolerance,
    );
  }

  const near: IAutoMovieVector3 = AutoMovieEngineVector3.add(start, {
    x: 0,
    y: -0.03,
    z: 0.06,
  });
  const nearPart = build(goal(near), ["lower"]);
  const nearHeld = prepareRead(nearPart)(hold);
  const nearMiss: number = AutoMovieEngineVector3.distance(
    forehead(nearHeld),
    near,
  );
  TestValidator.predicate(
    `the original near goal is reached (miss ${nearMiss} m)`,
    nearMiss <= tolerance,
  );
  TestValidator.predicate(
    "lowering leaves the root and legs at entry when the joints can reach",
    !nearPart.tracks.some((track) => track.type === "root") &&
      vclose(nearHeld.root, entry.root) &&
      bonesStay(nearHeld, legs),
  );

  for (const instant of ["start", "end"] as const) {
    const pose = read(phases.time(instant));
    TestValidator.predicate(
      `displayed pose at ${instant} matches entry`,
      vclose(pose.root, entry.root) && bonesStay(pose, [region.bone, ...legs]),
    );
  }

  const seconds: readonly number[] = [
    0.1,
    0.3,
    0.6,
    0.85,
    1.1,
    1.3,
    1.45,
    phases.time("end"),
  ];
  const sample = (time: number): string => JSON.stringify(read(time));
  const forward = seconds.map(sample);
  const backward = [...seconds].reverse().map(sample).reverse();
  const order: readonly number[] = [3, 7, 0, 6, 2, 5, 1, 4];
  const shuffled = new Array<string>(seconds.length);
  for (const i of order) shuffled[i] = sample(seconds[i]!);
  TestValidator.equals("backward sampling matches forward", backward, forward);
  TestValidator.equals("shuffled sampling matches forward", shuffled, forward);

  const reach = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    build(goal(AutoMovieEngineVector3.add(start, { x: 0, y: 0, z: 1 }))),
  );
  TestValidator.equals(
    "a goal a metre ahead is refused as out of reach",
    [reach?.kind, reach?.axis],
    ["reach", "goal.target"],
  );
  const hand = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    build(goal(target, { type: "hand", side: "right" })),
  );
  TestValidator.equals(
    "a hand effector is refused",
    [hand?.kind, hand?.axis],
    ["parameter", "goal.effector"],
  );

  TestValidator.predicate(
    "the joint-only part needs no root track",
    part.tracks.some((track) => track.type === "joint") &&
      !part.tracks.some((track) => track.type === "root"),
  );
  TestValidator.equals(
    "the part reports contact.point",
    part.defaults.map((use) => use.key),
    ["contact.point"],
  );
}
