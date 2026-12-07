import assert from "node:assert/strict";
import { test, describe } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieBone, IAutoMovieJointAxes, IAutoMovieJointPose, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanComposed, IAutoMovieMotionHumanInterruptRow, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanSegment, IAutoMoviePose, IAutoMoviePoseJointCodec, IAutoMovieQuaternion, IAutoMovieMotionHumanContactWindow, IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";
import { humanRig } from "../body-kinematics/humanRig";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { prepareHumanTransition } from "./prepareHumanTransition";

import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { nclose } from "@automovie/config";
test("binds a single rig codec across the cut while preserving both sides' shown samples", async (): Promise<void> => {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posed: ReturnType<typeof preparePosedHumanFrame> = preparePosedHumanFrame(original);
  const cut: number = 1;
  const duration: number = 0.25;
  const outgoingAngles: readonly [number, number, number] = [30, 15, 20];
  const enteredAngles: readonly [number, number, number] = [-15, 30, -35];
  const leftFits: IAutoMovieMotionHumanComposed.IFits = { leaf: [], carried: {} };
  const rightFits: IAutoMovieMotionHumanComposed.IFits = { leaf: [], carried: {} };
  const leftSeconds: number[] = [];
  const rightSeconds: number[] = [];
  const readLeft: IAutoMovieMotionHumanComposed["read"] = (t, _, near) => {
    leftSeconds.push(t);
    if (near !== undefined) assert.equal(near.fits, leftFits);
    return {
      posture: posture(t < cut ? 3 + 2 * (t - cut) : 50, outgoingAngles),
      fits: leftFits,
    };
  };
  const readRight: IAutoMovieMotionHumanComposed["leaf"] = (t, near) => {
    rightSeconds.push(t);
    if (near !== undefined) assert.equal(near.fits, rightFits);
    return { posture: enter(t), fits: rightFits };
  };
  function enter(t: number): IAutoMovieMotionHumanPosture {
    return posture(1 + 0.5 * (t - cut), enteredAngles);
  }
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    original,
    {},
    { posture: enter(cut), pose: posed(enter(cut)) },
  );
  const motion: IAutoMovieMotionHumanSegment["motion"] = preparedMotion.of([]);
  const source: IAutoMovieMotionHumanSegment = {
    index: 0,
    entry: 0,
    id: "outgoing",
    name: "stand",
    params: {},
    context,
    motion,
    offset: 0,
    entryTime: 0,
    end: cut,
    stops: [],
    composed: {
      motion,
      read: readLeft,
      own: (t: number): IAutoMovieMotionHumanPosture => readLeft(t).posture,
      leaf: (t: number): IAutoMovieMotionHumanComposed.IShown => readLeft(t),
      representative: (t: number): number => t,
    },
  };
  const segment: IAutoMovieMotionHumanSegment = {
    ...source,
    index: 1,
    entry: 1,
    id: "entered",
    offset: cut,
    entryTime: cut,
    end: cut + 1,
    composed: { ...source.composed, leaf: readRight },
  };
  const { flexion, abduction, twist }: IAutoMovieJointAxes =
    AutoMovieEngineHumanoidJointAxes.leftUpperArm!;
  const axes: readonly IAutoMovieJointAxes[] = [
    { flexion, abduction, twist, twistPlacement: "distal" },
    { flexion, abduction, twist, rotationOrder: "flexion-abduction-twist" },
  ];
  const rows: readonly Pick<IAutoMovieMotionHumanInterruptRow, "kind" | "blend">[] = [
    { kind: "redirect", blend: duration },
    { kind: "inertialize", blend: 0 },
  ];
  const repeated: (() => void)[] = [];
  for (const chart of axes) {
    const bones: IAutoMovieBone[] = original.skeleton.bones.map(
      (bone: IAutoMovieBone): IAutoMovieBone =>
        bone.bone === "leftUpperArm" ? { ...bone, axes: chart } : bone,
    );
    let reads: number = 0;
    const body: IAutoMovieMotionHumanBody = {
      ...original,
      skeleton: {
        id: original.skeleton.id,
        get bones(): IAutoMovieBone[] {
          ++reads;
          return bones;
        },
      },
    };
    const person: Pick<IAutoMovieMotionHumanSegment.IPerson, "performer"> = {
      performer: {
        body,
        subject: context.subject,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    };
    const codec: IAutoMoviePoseJointCodec.ICodec =
      AutoMovieEngineKinematics.preparePoseJointCodec(humanRig(body));
    const oneCodec: number = reads;
    assert.ok(oneCodec > 0);
    reads = leftSeconds.length = rightSeconds.length = 0;

    for (const row of rows)
      assert.deepEqual(prepareHumanTransition(person, source, segment, row), {
        kind: row.kind,
        duration: row.blend,
        source,
        cut,
      });
    assert.equal(reads + leftSeconds.length + rightSeconds.length, 0);

    const { offset }: IAutoMovieMotionHumanSegment.ITransition =
      prepareHumanTransition(person, source, segment, { kind: "inertialize", blend: duration });
    assert.ok(offset);
    const previous: number = cut - 2 ** -53;
    assert.deepEqual(leftSeconds, [previous, previous, cut - 0.001, cut - 0.002]);
    assert.deepEqual(rightSeconds, [cut, cut, cut + 0.001, cut + 0.002]);

    const display = (elapsed: number): IAutoMoviePose =>
      offset(elapsed, posed(enter(cut + elapsed)));
    const atCut: IAutoMoviePose = display(0);
    assert.ok(Math.abs(atCut.root!.translation.x - 3) < 1e-12);
    const epsilon: number = 1e-6;
    const first: number = display(epsilon).root!.translation.x - atCut.root!.translation.x;
    const second: number = display(2 * epsilon).root!.translation.x - atCut.root!.translation.x;
    assert.ok(Math.abs((4 * first - second) / (2 * epsilon) - 2) < 1e-6);
    assert.deepEqual(display(duration), posed(enter(cut + duration)));

    const arm: number = AutoMovieEngineBoneIndex.leftUpperArm;
    // At half time Bollo's zero-rate offset retains (1/2)^4 * 3 of the arc.
    const expected: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
      codec.rotation(arm, enteredAngles),
      codec.rotation(arm, outgoingAngles),
    )(3 / 16);
    const half: IAutoMoviePose = display(duration / 2);
    const joint: IAutoMovieJointPose = half.joints[0]!;
    const shown: IAutoMovieQuaternion = codec.rotation(arm, [
      joint.flexion!, joint.abduction!, joint.twist!,
    ]);
    assert.ok(AutoMovieEngineQuaternion.angle(shown, expected) < 1e-8);
    assert.equal(reads, oneCodec);
    repeated.push((): void => {
      assert.deepEqual(display(duration / 2), half);
      assert.equal(reads, oneCodec);
    });
  }
  for (const verify of repeated) verify();
});

function posture(
  x: number,
  angles: readonly [number, number, number],
): IAutoMovieMotionHumanPosture {
  return {
    root: { x, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftUpperArm: angles },
    limbs: {},
  };
}

/**
 * A continuous material seat preserves the incoming root through an
 * inertialized cut. The arm still inherits the outgoing pose and decays.
 *
 * Scenarios:
 *
 * 1. Named and unnamed reads of the same material seat retain the incoming
 *    root. Another point, another carrier and a shorter contact use decay.
 * 2. A floor seat hands over to a material seat when their roots coincide.
 * 3. The same joint offset applies with or without root retention.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes compatible seats, the coincident floor handoff and ordinary joint decay.
 * @evidence contracts/development/testing.md#behavioral-verification Binds the transition of two placed postures with prepared seat windows and observes overlapping and mismatched support at the cut and within the blend.
 * @evidence contracts/development/testing.md#independent-expectations A compatible seat keeps the incoming root (1, 2, 3). Otherwise the transition starts at the outgoing X of 0.75 m. At the cut every arm inherits 10 degrees and has the same offset after 0.2 s regardless of root retention.
 */
describe("prepareHumanTransition seat carry", () => {
  test("keeps the incoming root through a compatible seat while the arm decays alike", async () => {
    const { state, context } = await standingPerformanceState();
    const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
    const template: IAutoMovieMotionHumanSegment = person.segments[0]!;
    const incoming: IAutoMovieMotionHumanPosture = {
      ...person.initial,
      root: { x: 1, y: 2, z: 3 },
      joints: { leftUpperArm: [20, 0, 0] },
      limbs: {},
    };
    const pose: IAutoMoviePose = preparePosedHumanFrame(person.performer.body)(
      incoming,
    );
    const material: IAutoMovieMotionHumanContactWindow.ISupport = {
      kind: "prop",
      subject: "horse",
      point: "saddle",
    };
    const floor: IAutoMovieMotionHumanContactWindow.ISupport = { kind: "ground" };
    const fits: IAutoMovieMotionHumanComposed.IFits = { leaf: [], carried: {} };
    const cases: readonly [
      string,
      IAutoMovieMotionHumanContactWindow.ISupport,
      number,
      number,
      boolean,
    ][] = [
      ["the same named saddle", material, 0.75, 0.5, true],
      [
        "an unnamed seat on the carrier",
        { kind: "prop", subject: "horse" },
        0.75,
        0.5,
        true,
      ],
      ["another saddle", { ...material, point: "other" }, 0.75, 0.5, false],
      ["another carrier", { ...material, subject: "other" }, 0.75, 0.5, false],
      ["a coincident floor seat", floor, 1, 0.5, true],
      ["a separated floor seat", floor, 0.75, 0.5, false],
      ["a seat that releases during the blend", material, 0.75, 0.4, false],
    ];
    function flexion(read: IAutoMoviePose): number {
      return read.joints.find(({ bone }) => bone === "leftUpperArm")!.flexion!;
    }
    let expected: number | undefined;
    for (const [name, before, sourceX, end, retained] of cases) {
      const outgoing: IAutoMovieMotionHumanPosture = {
        ...incoming,
        root: { ...incoming.root, x: sourceX },
        joints: { leftUpperArm: [10, 0, 0] },
      };
      const source: IAutoMovieMotionHumanSegment = {
        ...template,
        end: 0.25,
        composed: {
          ...template.composed,
          read: () => ({ posture: outgoing, fits }),
        },
      };
      const contact: IAutoMovieMotionHumanPreparedContact = {
        part: "seat",
        kind: "seat",
        start: 0.25,
        end,
        support: material,
      };
      const transition = prepareHumanTransition(
        person,
        source,
        {
          ...template,
          offset: 0,
          entryTime: 0.25,
          context: {
            ...context,
            entry: {
              ...context.entry,
              base: { kind: "seated" },
              supports: [{ part: "seat", kind: "seat", support: before }],
            },
          },
          motion: { ...template.motion, end: 1, contacts: [contact] },
          composed: {
            ...template.composed,
            leaf: () => ({ posture: incoming, fits }),
          },
        },
        { kind: "inertialize", blend: 0.25 },
      );
      const atCut: IAutoMoviePose = transition.offset!(0, pose);
      const during: IAutoMoviePose = transition.offset!(0.2, pose);
      const joint: number = flexion(during);
      expected ??= joint;
      assert.ok(nclose(atCut.root!.translation.x, retained ? 1 : sourceX, 1e-9) &&
          (during.root === pose.root) === retained &&
          nclose(flexion(atCut), 10, 1e-9) &&
          joint > 10 &&
          joint < 20 &&
          nclose(joint, expected, 1e-9), name);
    }
  });
});
