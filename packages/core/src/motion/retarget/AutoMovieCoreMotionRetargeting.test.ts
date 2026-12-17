import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieBone,
  IAutoMovieConstraintViolation,
  IAutoMovieConstraintError,
  IAutoMovieHumanoidRetargetResult,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePreserveRetargetContacts,
  IAutoMovieResolvedBone,
  IAutoMovieRetargetContactProps,
  IAutoMovieRetargetHandContact,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMotionRetargeting,
  AutoMovieCoreViolationCollector,
  type IAutoMovieCoreMotionRetargetChains as Chains,
} from "../../index";
import { indexSkeletonTopology } from "../../internal/kinematics/forward-kinematics/indexSkeletonTopology";
import type { IContactEffector } from "../../internal/motion-retargeting/IContactEffector";
import type { IFramePin } from "../../internal/motion-retargeting/IFramePin";
import { prepareCorrectFrame } from "../../internal/motion-retargeting/prepareCorrectFrame";
import { prepareEffectors } from "../../internal/motion-retargeting/prepareEffectors";
import { retargetMotion } from "../../internal/motion-retargeting/retargetMotion";
import { prepareResolvePose } from "../../internal/pose-resolution/prepareResolvePose";
import { hasViolation } from "../../internal/test/archetypes/hasViolation";
import { createRetargetContactRig } from "../../internal/test/engine/createRetargetContactRig";
import {
  retargetValidationFixture,
} from "../../internal/test/engine/retargetValidationFixture";

function frame(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

const { motion, skeleton } = retargetValidationFixture;

describe("AutoMovieCoreMotionRetargeting explicit foot holds", (): void => {
  const source: IAutoMovieSkeleton = createRetargetContactRig("source-rig", 1);
  const target: IAutoMovieSkeleton = createRetargetContactRig("target-rig", 1);
  const resolve: ReturnType<typeof prepareResolvePose> = prepareResolvePose(target, {}, {});

  function take(): IAutoMovieMotion {
    const clip: IAutoMovieMotion = motion(0, [0, 0.25, 0.5, 0.75, 1]);
    for (const key of clip.keyframes)
      key.pose.root = {
        translation: { x: 0, y: 0, z: key.time },
        rotation: frame(0, 0, 0).rotation,
        scale: { x: 1, y: 1, z: 1 },
      };
    return clip;
  }

  function run(clip: IAutoMovieMotion, contacts: IAutoMovieRetargetContactProps): IAutoMovieHumanoidRetargetResult {
    return AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
      source, target, motion: clip, contacts,
      sourceRestFrames: {}, targetRestFrames: {},
      sourceJointAxes: {}, targetJointAxes: {},
    });
  }

  test("holds a reachable point and frees the foot exactly at release", (): void => {
    const clip: IAutoMovieMotion = take();
    // Lower the hips to put the earlier foot position inside the 1 m reach.
    clip.keyframes[2]!.pose.root!.translation.y = -0.1;
    const held: IAutoMovieHumanoidRetargetResult = run(clip, {
      plants: [{ foot: "leftFoot", start: 0.25, release: 0.75 }],
      get groundY(): number { throw new Error("Explicit feet must bypass ground reads."); },
    });
    assert.ok(held.success, JSON.stringify(held));
    const slide: IAutoMovieHumanoidRetargetResult = run(clip, {});
    assert.ok(slide.success);
    for (const result of [held, slide]) {
      for (const key of result.value.motion.keyframes) {
        for (const foot of resolve(key.pose)) {
          if (foot.bone !== "leftFoot" && foot.bone !== "rightFoot") continue;
          const pinned: boolean = result === held && key.time === 0.5 && foot.bone === "leftFoot";
          const { x, y, z } = foot.worldPosition;
          // Equal half-metre links at rest put the foot directly below the hip.
          // Allow 1 pm for the two-bone solve and clinical-angle FK round trip.
          assert.ok(nclose(x, foot.bone === "leftFoot" ? 0.125 : -0.125, 1e-12));
          assert.ok(nclose(y, pinned ? 0 : key.pose.root!.translation.y, 1e-12));
          assert.ok(nclose(z, pinned ? 0.25 : key.time, 1e-12));
        }
      }
    }
  });

  test("reports the worst interior miss and reanchors adjacent holds", (): void => {
    const clip: IAutoMovieMotion = take();
    for (const key of clip.keyframes) key.pose.root!.translation.z = 0;
    clip.keyframes[1]!.pose.root!.translation.y = 0.25;
    clip.keyframes[2]!.pose.root!.translation.y = 0.5;
    clip.keyframes[3]!.pose.root!.translation.y = 0.5;
    clip.keyframes[4]!.pose.root!.translation.y = 0.625;
    const result: IAutoMovieHumanoidRetargetResult = run(clip, {
      plants: [
        { foot: "leftFoot", start: 0, release: 0.5 },
        { foot: "leftFoot", start: 0.5 },
        { foot: "rightFoot", start: 0.75 },
      ],
      tolerance: 0.05,
    });
    assert.ok(result.success);
    assert.equal(result.warnings?.length, 2);
    // A straight, unit-length leg cannot extend below its translated sole.
    for (const [index, bone, anchor] of [[1, "leftFoot", 0], [4, "rightFoot", 0.5]] as const) {
      const warning: IAutoMovieConstraintError | undefined = result.warnings?.find(
        (item: IAutoMovieConstraintError): boolean => item.path === `$input.motion.keyframes[${index}].pose.joints["${bone}"]`,
      );
      assert.ok(warning && typeof warning.value === "number" && warning.overshoot !== undefined);
      const foot: IAutoMovieResolvedBone | undefined = resolve(result.value.motion.keyframes[index]!.pose)
        .find((item: IAutoMovieResolvedBone): boolean => item.bone === bone);
      assert.ok(foot);
      // Metre-scale FK and subtraction of the warning budget allow 1 pm.
      assert.ok(nclose(warning.value, index === 1 ? 0.25 : 0.125, 1e-12));
      assert.ok(nclose(warning.value, foot.worldPosition.y - anchor, 1e-12));
      assert.ok(nclose(warning.overshoot, warning.value - 0.05, 1e-12));
    }
  });

  test("refuses overlapping, reversed, nonfinite and unkeyed plants before live reads", (): void => {
    const result: IAutoMovieHumanoidRetargetResult = run(take(), {
      plants: [
        { foot: "leftFoot", start: 0, release: 0.5 },
        { foot: "leftFoot", start: 0.25, release: 0.25 },
        { foot: "rightFoot", start: 0.1, release: Infinity },
      ],
      get groundY(): number { throw new Error("An invalid plan must not read terrain."); },
    });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map((item: IAutoMovieConstraintError): string => item.path), [
      "$input.contacts.plants[1].release",
      "$input.contacts.plants[1].start",
      "$input.contacts.plants[2].release",
      "$input.contacts.plants[2].start",
    ]);
  });
});

describe("AutoMovieCoreMotionRetargeting.preparePreserveRetargetContacts", (): void => {
  const left: IAutoMovieRetargetHandContact = {
    hand: "leftHand", upper: "leftUpperArm", lower: "leftLowerArm", start: 0.5, end: 0.75,
  };
  const right: IAutoMovieRetargetHandContact = {
    hand: "rightHand", upper: "rightUpperArm", lower: "rightLowerArm", start: 0.25, end: 0.5,
  };
  const source: IAutoMovieSkeleton = createRetargetContactRig("source-rig", 1);
  const target: IAutoMovieSkeleton = createRetargetContactRig("target-rig", 0.75);
  test("ordinary retargeting skips source hand bindings between authored keys", (): void => {
    function sourceReads(hands: IAutoMovieRetargetHandContact[]): number {
      let reads: number = 0;
      const counted: IAutoMovieSkeleton = {
        ...source,
        bones: source.bones.map((bone: IAutoMovieBone): IAutoMovieBone =>
          bone.bone !== "leftHand" ? bone : {
            ...bone,
            get rest(): IAutoMovieTransform {
              ++reads;
              return bone.rest;
            },
          },
        ),
      };
      const result: ReturnType<typeof AutoMovieCoreMotionRetargeting.retargetHumanoidMotion> =
        AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
          source: counted,
          target: createRetargetContactRig("target-rig", 1),
          motion: motion(0, [0, 0.25, 0.5, 0.75, 1]),
          contacts: { hands },
        });
      assert.ok(result.success);
      return reads;
    }
    // Admission and characterization read the same rest data in every case.
    const baseline: number = sourceReads([]);
    assert.equal(sourceReads([{ ...left, start: 0.3, end: 0.4 }]), baseline);
    const one: number = sourceReads([{ ...left, end: 0.5 }]);
    assert.ok(one > baseline);
    assert.equal(sourceReads([left, { ...left, start: 0, end: 0 }]), one);
  });

  const fixed: Omit<IAutoMoviePreserveRetargetContacts.IProps, "sourceMotion" | "retargeted" | "collector" | "contacts"> = {
    source, target, sourceFloor: 0, rootScale: 1,
    sourceJointAxes: {}, sourceRestFrames: {}, targetJointAxes: {}, targetRestFrames: {},
  };

  test("keeps dense correction, declaration order, prior pose and the first tied warning", (): void => {
    const collector: AutoMovieCoreViolationCollector = new AutoMovieCoreViolationCollector();
    const ground: number[] = [];
    const correct: ReturnType<typeof AutoMovieCoreMotionRetargeting.preparePreserveRetargetContacts> =
      AutoMovieCoreMotionRetargeting.preparePreserveRetargetContacts({
        ...fixed, collector,
        contacts: {
          hands: [
            { ...left, upper: "hips" },
            right,
            { ...left, start: 0.25, end: 0.5 },
            left,
          ],
          groundY(x: number): number {
            ground.push(x);
            return 0;
          },
        },
      });
    const sourceMotion: IAutoMovieMotion = motion(0, [0, 0.25, 0.5, 0.75, 1]);
    // A bent hand after the tied straight reaches exercises continuity.
    sourceMotion.keyframes[3]!.pose.joints.push({
      bone: "leftLowerArm", flexion: 100, abduction: 0, twist: 0,
    });
    const retargeted: IAutoMovieMotion = retargetMotion(sourceMotion, target.id, 1, undefined);
    const actual: IAutoMovieMotion = correct({ sourceMotion, retargeted });
    // Both feet stay planted. Their exact pins leave the pose unchanged.
    assert.equal(ground.length, 10);
    for (const [i, x] of ground.entries())
      assert.ok(nclose(x, i < 5 ? 0.125 : -0.125, 0));
    const effectors: IContactEffector[] = [left, right].map(
      ({ hand, upper, lower }: IAutoMovieRetargetHandContact): IContactEffector => ({
        effector: hand, bone: AutoMovieCoreBoneIndex[hand], chain: { effector: hand, upper, lower },
      }),
    );
    const dense: ReturnType<typeof prepareEffectors> = prepareEffectors(
      source, indexSkeletonTopology(source), {}, {}, ["leftHand", "rightHand"],
    );
    const solve: ReturnType<typeof prepareCorrectFrame> = prepareCorrectFrame({
      effectors, skeleton: target, topology: indexSkeletonTopology(target), jointAxes: {}, restFrames: {},
    });
    const order: number[][] = [[], [1, 0], [0, 1], [0], []];
    const expected: IAutoMovieKeyframe[] = [];
    for (const [index, keyframe] of retargeted.keyframes.entries()) {
      const all: ReturnType<typeof dense> = dense(sourceMotion.keyframes[index]!.pose);
      const pins: IFramePin[] = order[index]!.map((place: number): IFramePin => ({
        place, target: all[effectors[place]!.bone]!.worldPosition,
      }));
      expected.push(solve({ keyframe, pins, referencePose: expected.at(-1)?.pose }).keyframe);
    }
    assert.deepEqual({ ...actual, keyframes: [] }, { ...retargeted, keyframes: [] });
    assert.equal(actual.keyframes.length, expected.length);
    for (const [index, frame] of actual.keyframes.entries()) {
      const wanted: IAutoMovieKeyframe = expected[index]!;
      assert.deepEqual({ ...frame, pose: null }, { ...wanted, pose: null });
      assert.deepEqual({ ...frame.pose, joints: [] }, { ...wanted.pose, joints: [] });
      assert.equal(frame.pose.joints.length, wanted.pose.joints.length);
      for (const [i, joint] of frame.pose.joints.entries()) {
        const reference: IAutoMovieJointPose = wanted.pose.joints[i]!;
        assert.equal(joint.bone, reference.bone);
        for (const key of ["flexion", "abduction", "twist"] as const) {
          const a: number | null = joint[key];
          const b: number | null = reference[key];
          if (a === null || b === null) assert.equal(a, b);
          else assert.ok(nclose(a, b, 0));
        }
      }
    }
    assert.deepEqual(collector.items.map((item: IAutoMovieConstraintViolation): string => item.path), [
      '$input.motion.keyframes[1].pose.joints["rightHand"]',
      '$input.motion.keyframes[1].pose.joints["leftHand"]',
    ]);
  });

  test("skips an unresolved target chain and bypasses the entire disabled pass", (): void => {
    const sourceMotion: IAutoMovieMotion = motion(0, [0, 0.5, 1]);
    const incomplete: IAutoMovieSkeleton = skeleton("target-rig", 45);
    const retargeted: IAutoMovieMotion = retargetMotion(sourceMotion, incomplete.id, 1, undefined);
    const skip: ReturnType<typeof AutoMovieCoreMotionRetargeting.preparePreserveRetargetContacts> =
      AutoMovieCoreMotionRetargeting.preparePreserveRetargetContacts({
        ...fixed, target: incomplete, contacts: { hands: [left] },
        collector: new AutoMovieCoreViolationCollector(),
      });
    assert.equal(skip({ sourceMotion, retargeted }), retargeted);
    const disabled: ReturnType<typeof AutoMovieCoreMotionRetargeting.retargetHumanoidMotion> =
      AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
        source, target, motion: sourceMotion,
        contacts: {
          enabled: false,
          hands: [left],
          groundY(): never { throw new Error("disabled ground read"); },
        },
      });
    assert.ok(disabled.success);
    assert.equal(disabled.value.characterization.contactPolicy, "carry-joint-angles");
  });

  test("admits inactive joints before the first ground call and propagates a thrown ground query", (): void => {
    const failure: Error = new Error("ground unavailable");
    let calls: number = 0;
    const policy: IAutoMovieRetargetContactProps = {
      hands: [left],
      groundY(): number {
        ++calls;
        throw failure;
      },
    };
    const sourceMotion: IAutoMovieMotion = motion(0, [0, 0.5, 1]);
    const retargeted: IAutoMovieMotion = retargetMotion(sourceMotion, target.id, 1, undefined);
    const collector: AutoMovieCoreViolationCollector = new AutoMovieCoreViolationCollector();
    const invalid: ReturnType<typeof AutoMovieCoreMotionRetargeting.preparePreserveRetargetContacts> =
      AutoMovieCoreMotionRetargeting.preparePreserveRetargetContacts({
        ...fixed, collector, contacts: policy,
        sourceJointAxes: {
          leftHand: {
            flexion: { x: 0, y: 0, z: 0 },
            abduction: { x: 0, y: 0, z: 1 },
            twist: { x: 0, y: 1, z: 0 },
          },
        },
      });
    sourceMotion.keyframes[2]!.pose.joints = [
      { bone: "leftHand", flexion: 0, abduction: 0, twist: 0 },
    ];
    assert.throws((): IAutoMovieMotion => invalid({ sourceMotion, retargeted }), /axes.flexion must have non-zero length/);
    assert.equal(calls, 0);
    const valid: ReturnType<typeof AutoMovieCoreMotionRetargeting.preparePreserveRetargetContacts> =
      AutoMovieCoreMotionRetargeting.preparePreserveRetargetContacts({ ...fixed, collector, contacts: policy });
    assert.throws((): IAutoMovieMotion => valid({ sourceMotion, retargeted }), (error: unknown): boolean => error === failure);
    assert.equal(calls, 1);
  });
});

describe("AutoMovieCoreMotionRetargeting.retargetChains", (): void => {
  /**
   * Pins four independent foot plants under pelvis travel.
   *
   * Scenarios:
   * 1. A moving pelvis passes over four bent legs whose source feet stand still.
   * 2. A backwards read preserves every world-space foot anchor.
   * 3. An unknown chain bone refuses before sampling.
   */
  test("pins four independent foot plants under pelvis travel", (): void => {
    const bones: Chains.IBone[] = [
      { id: "body", parent: null, rest: frame(0, 1, 0) },
    ];
    const chains: Chains.IChain[] = [];
    for (const [i, x, z] of [
      [0, -1, -1],
      [1, 1, -1],
      [2, -1, 1],
      [3, 1, 1],
    ] as const) {
      const ids = ["hip", "knee", "toe"].map((part) => part + i);
      bones.push(
        { id: ids[0]!, parent: "body", rest: frame(x, 0, z) },
        { id: ids[1]!, parent: ids[0]!, rest: frame(0.3, -0.5, 0) },
        { id: ids[2]!, parent: ids[1]!, rest: frame(-0.3, -0.5, 0) },
      );
      chains.push({ name: "leg" + i, source: ids, target: ids });
    }
    const names = chains.map((c) => c.name);
    const props: Chains.IProps = {
      source: bones,
      target: bones,
      chains,
      duration: 1,
      rate: 4,
      operations: [
        { type: "pelvis", source: "body", target: "body" },
        { type: "fk" },
        { type: "ik", chains: names },
        { type: "plant", chains: names, speed: 1e-8, blend: 0 },
      ],
      pose: (t) => ({
        bones: bones.map((bone, i) =>
          i === 0
            ? frame(t * 0.1, 1, 0)
            : bone.parent === "body"
              ? frame(bone.rest.position.x - t * 0.1, 0, bone.rest.position.z)
              : bone.rest,
        ),
      }),
    };
    const result = AutoMovieCoreMotionRetargeting.retargetChains(props);
    if (!result.success) throw new Error(result.errors.map(({ fix }) => fix).join(" "));
    assert.ok(result.value);
    if (result.value.plants.length !== 4)
      throw new Error("Expected four held feet.");
    for (const t of [0.83, 0.15, 1]) {
      const pose = result.value.at(t);
      for (let leg = 0; leg < 4; ++leg) {
        let x = pose.bones[0]!.position.x,
          y = 1,
          angle = 0;
        for (const local of pose.bones.slice(1 + 3 * leg, 4 + 3 * leg)) {
          x +=
            Math.cos(angle) * local.position.x -
            Math.sin(angle) * local.position.y;
          y +=
            Math.sin(angle) * local.position.x +
            Math.cos(angle) * local.position.y;
          angle += 2 * Math.atan2(local.rotation.z, local.rotation.w);
        }
        if (Math.hypot(x - (leg % 2 ? 1 : -1), y) > 0.001)
          throw new Error("A planted toe moved by more than one millimetre.");
      }
    }
    const invalid = AutoMovieCoreMotionRetargeting.retargetChains({
      ...props,
      chains: [{ name: "leg", source: ["missing"], target: ["body"] }],
    });
    if (invalid.success || invalid.errors[0]!.cause !== "chains")
      throw new Error("Unknown bone admitted.");
  });
});

describe("AutoMovieCoreMotionRetargeting.retargetHumanoidMotion", (): void => {
  /**
   * Retargeting admits only motion already valid in its declared source rig.
   *
   * Scenarios:
   *
   * 1. A source-valid clip reaches target conversion with successful validation and
   *    the requested target identity.
   * 2. A pose accepted by the target's wider ROM is still refused when it exceeds
   *    the source rig's authored ROM.
   * 3. A clip with a reversed source clock is refused at its source-motion path
   *    before conversion can relabel it as target motion.
   * 4. Enabled contacts reject negative tolerance and reversed or out-of-clip hand
   *    windows by their own paths; disabled contacts ignore unused policy and
   *    zero tolerance/single-frame windows remain valid.
   */
  test("retargeting admits only motion already valid in its declared source rig", (): void => {
    const source: IAutoMovieSkeleton = skeleton("source-rig", 30);
    const target: IAutoMovieSkeleton = skeleton("target-rig", 180);

    const accepted: ReturnType<
      typeof AutoMovieCoreMotionRetargeting.retargetHumanoidMotion
    > = AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
      motion: motion(20),
      source,
      target,
      contacts: { enabled: false },
    });
    assert.ok(accepted.success && accepted.value !== null);
    assert.equal(accepted.value.motion.skeleton, "target-rig", "source-valid motion reaches target conversion");

    const sourceRomFailure: ReturnType<
      typeof AutoMovieCoreMotionRetargeting.retargetHumanoidMotion
    > = AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
      motion: motion(60),
      source,
      target,
      contacts: { enabled: false },
    });
    assert.deepEqual({
        refused: !sourceRomFailure.success && sourceRomFailure.value === null,
        located: hasViolation(
          sourceRomFailure,
          "rom",
          "$input.motion.keyframes[0].pose.joints[0].flexion",
        ),
      }, { refused: true, located: true }, "source ROM failure is not laundered through a wider target ROM");

    const sourceClockFailure: ReturnType<
      typeof AutoMovieCoreMotionRetargeting.retargetHumanoidMotion
    > = AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
      motion: motion(20, [0.75, 0.5]),
      source,
      target,
      contacts: { enabled: false },
    });
    assert.deepEqual({
        refused: !sourceClockFailure.success && sourceClockFailure.value === null,
        located: hasViolation(
          sourceClockFailure,
          "temporal",
          "$input.motion.keyframes[1].time",
        ),
      }, { refused: true, located: true }, "source temporal failure remains located on the source clip");
    const hand: NonNullable<IAutoMovieRetargetContactProps["hands"]>[number] = {
      hand: "leftHand",
      upper: "leftUpperArm",
      lower: "leftLowerArm",
      start: 0,
      end: 1,
    };
    const cases: {
      contacts: IAutoMovieRetargetContactProps;
      path: string;
      kind: "range" | "temporal";
    }[] = [
      {
        contacts: { tolerance: -0.01 },
        path: "$input.contacts.tolerance",
        kind: "range",
      },
      ...[-0.01, 1.01].map((start: number): (typeof cases)[number] => ({
        contacts: { hands: [{ ...hand, start }] },
        path: "$input.contacts.hands[0].start",
        kind: "range",
      })),
      ...[-0.01, 1.01].map((end: number): (typeof cases)[number] => ({
        contacts: { hands: [{ ...hand, end }] },
        path: "$input.contacts.hands[0].end",
        kind: "range",
      })),
      {
        contacts: { hands: [{ ...hand, start: 0.8, end: 0.2 }] },
        path: "$input.contacts.hands[0].end",
        kind: "temporal",
      },
    ];
    for (const entry of cases) {
      const result: ReturnType<
        typeof AutoMovieCoreMotionRetargeting.retargetHumanoidMotion
      > = AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
        motion: motion(20),
        source,
        target,
        contacts: entry.contacts,
      });
      assert.deepEqual({
          nullMotion: !result.success && result.value === null,
          located: hasViolation(result, entry.kind, entry.path),
        }, { nullMotion: true, located: true }, `contact policy refuses ${entry.path}`);
    }
    for (const contacts of [
      { enabled: false, tolerance: -1, hands: [{ ...hand, start: -1 }] },
      { tolerance: 0, groundY: 0, hands: [{ ...hand, start: 1, end: 1 }] },
    ])
      assert.ok(AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
            motion: motion(20),
            source,
            target,
            contacts,
          }).success, "unused disabled policy and inclusive zero-tolerance boundary remain valid");
  });

  /**
   * Retarget admission collects sparse articulated keys and explicit requirements.
   *
   * Scenarios:
   *
   * 1. The last of 33 keys adds the left upper arm. Explicit head and right hand
   *    requirements appear once each and all missing target bones sort by name.
   * 2. One collection read plus two source clock reads and two per adjacent pair
   *    bound the native keyframe list reads before the target refusal.
   * 3. A later call with neither the last joint nor the explicit requirements can
   *    retarget onto the same target rig.
   */
  test("retarget admission collects sparse articulated keys and explicit requirements", (): void => {
    const source: IAutoMovieSkeleton = skeleton("source-rig", 30);
    const arm: IAutoMovieSkeleton["bones"][number] = source.bones[1]!;
    source.bones.push({ ...arm, bone: "head" }, { ...arm, bone: "rightHand" });
    const target: IAutoMovieSkeleton = skeleton("target-rig", 180);
    target.bones[1] = { ...target.bones[1]!, bone: "spine" };

    const clip: IAutoMovieMotion = motion(
      0,
      Array.from(
        { length: 33 },
        (_value: unknown, index: number): number => index / 32,
      ),
    );
    for (const keyframe of clip.keyframes.slice(0, -1)) keyframe.pose.joints = [];

    let reads: number = 0;
    const counted: IAutoMovieMotion = {
      ...clip,
      get keyframes(): IAutoMovieKeyframe[] {
        ++reads;
        return clip.keyframes;
      },
    };
    const refused: ReturnType<
      typeof AutoMovieCoreMotionRetargeting.retargetHumanoidMotion
    > = AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
      motion: counted,
      source,
      target,
      requiredBones: ["rightHand", "head", "rightHand"],
      contacts: { enabled: false },
    });
    if (refused.success)
      throw new Error("Expected missing target joints.");
    assert.deepEqual(refused.errors
        .map((violation): string => violation.path)
        .filter((path: string): boolean => path.startsWith("$input.target.bones[")), [
        '$input.target.bones["head"]',
        '$input.target.bones["leftUpperArm"]',
        '$input.target.bones["rightHand"]',
      ], "late and explicit requirements are reported once in canonical order");
    assert.ok(reads <= 1 + 2 * clip.keyframes.length, `one required-bone collection read (${reads} total keyframe list reads)`);

    clip.keyframes.at(-1)!.pose.joints = [];
    const accepted: ReturnType<
      typeof AutoMovieCoreMotionRetargeting.retargetHumanoidMotion
    > = AutoMovieCoreMotionRetargeting.retargetHumanoidMotion({
      motion: clip,
      source,
      target,
      contacts: { enabled: false },
    });
    assert.ok(accepted.success && accepted.value !== null);
    assert.equal(accepted.value.motion.skeleton, "target-rig", "a new call has no leftover bone requirements");
  });
});
