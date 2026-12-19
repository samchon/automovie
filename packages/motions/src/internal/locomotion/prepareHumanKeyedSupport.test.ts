import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  AutoMovieCoreVelocityDt,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { STOOD_POSTURE } from "../base/STOOD_POSTURE";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { evaluatorPrepareRead } from "../evaluator/evaluatorPrepareRead";
import { prepareReadHumanFoot } from "../foot-support/prepareReadHumanFoot";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHumanKeyedSupport } from "./prepareHumanKeyedSupport";

type Instant = "leave" | "land" | "end";
const LEAVE: number = 0.5;
const LAND: number = 1.2;
const END: number = 2;

/** A lunge on the right leg with the left one behind. */
const LUNGE = {
  joints: {
    rightUpperLeg: [45, 0, 0],
    rightLowerLeg: [45, 0, 0],
    leftUpperLeg: [-15, 0, 0],
    leftLowerLeg: [20, 0, 0],
  },
} as const;

describe("prepareHumanKeyedSupport", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  test("keeps feet without a target where they were entered", () => {
    const { bones } = play({
      contacts: [foot("left"), foot("right")],
      keys: [
        {
          time: "land",
          posture: {
            joints: {
              leftUpperLeg: [50, 0, 0],
              rightUpperLeg: [50, 0, 0],
              leftLowerLeg: [80, 0, 0],
              rightLowerLeg: [80, 0, 0],
            },
          },
        },
      ],
    });
    const first: IAutoMovieResolvedBones = bones(0);
    for (const t of [0.4, 0.9, LAND, 1.7])
      for (const name of ["leftFoot", "rightFoot"] as const)
        assert.ok(
          AutoMovieCoreVector3.distance(
            place(bones(t), name),
            place(first, name),
          ) < 0.001,
          `${name} moves at ${t} s`,
        );
    assert.ok(place(bones(LAND), "hips").y < place(first, "hips").y - 0.1);
  });

  test("raises the heels over balls that stay where they bear", () => {
    const { bones, part } = play({
      contacts: (["left", "right"] as const).map(
        (side) => ({ effector: { type: "foot", side, point: "ball" } }) as const,
      ),
      keys: [
        {
          time: "land",
          posture: {
            joints: {
              leftFoot: [-30, 0, 0],
              rightFoot: [-30, 0, 0],
              leftToes: [30, 0, 0],
              rightToes: [30, 0, 0],
            },
          },
        },
      ],
      balance: "free",
    });
    const ball = (t: number, side: "left" | "right"): IAutoMovieVector3 =>
      prepareReadHumanFoot(body)(bones(t))
        .sockets(side)
        .find(({ socket }) => socket === "ball")!.point;
    for (const t of [0.3, 0.9, LAND, 1.6])
      for (const side of ["left", "right"] as const)
        assert.ok(
          AutoMovieCoreVector3.distance(ball(t, side), ball(0, side)) < 0.002,
          `the ${side} ball moves at ${t} s`,
        );
    assert.ok(
      place(bones(LAND), "leftFoot").y > place(bones(0), "leftFoot").y + 0.03,
    );
    assert.equal(part.bears, true);
  });

  test("keeps the soles down through a hinge of nearly straight legs", () => {
    const { bones } = play({
      contacts: [foot("left"), foot("right")],
      keys: [
        {
          time: "land",
          posture: {
            pitch: 65,
            joints: {
              leftUpperLeg: [75, 0, 0],
              rightUpperLeg: [75, 0, 0],
              leftLowerLeg: [15, 0, 0],
              rightLowerLeg: [15, 0, 0],
              leftFoot: [5, 0, 0],
              rightFoot: [5, 0, 0],
            },
          },
          stop: true,
        },
      ],
      balance: "free",
    });
    const first: IAutoMovieResolvedBones = bones(0);
    for (const t of [0.2, 0.4, 0.6, 0.8, 1, LAND])
      for (const name of ["leftFoot", "rightFoot"] as const)
        assert.ok(
          AutoMovieCoreVector3.distance(
            place(bones(t), name),
            place(first, name),
          ) <= AutoMovieCoreFilmTolerance.SITE,
          `${name} moves ${AutoMovieCoreVector3.distance(place(bones(t), name), place(first, name))} m at ${t} s`,
        );
  });

  test("lands a foot without a target where the posture brings it", () => {
    const { bones, part } = play({
      contacts: [
        foot("right"),
        { ...foot("left"), end: "leave" },
        { ...foot("left"), start: "land" },
      ],
      keys: [{ time: "land", posture: LUNGE }],
      balance: "free",
    });
    const step: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      place(bones(LAND), "leftFoot"),
      place(bones(0), "leftFoot"),
    );
    assert.ok(step.z < -0.2, `the foot lands ${step.z} m behind`);
    const soles = prepareReadHumanFoot(body);
    for (const { socket, point } of soles(bones(LAND)).sockets("left"))
      assert.ok(
        Math.abs(point.y) < 0.002,
        `the ${socket} lands ${point.y} m over the floor`,
      );
    // Its sole clears the floor before it travels and while it does.
    for (let t: number = LEAVE; t < LAND; t += AutoMovieCoreVelocityDt) {
      const now: number = Math.min(
        ...soles(bones(t)).sockets("left").map(({ point }) => point.y),
      );
      const travelled: number = Math.min(
        AutoMovieCoreVector3.distance(
          place(bones(t), "leftFoot"),
          place(bones(LEAVE), "leftFoot"),
        ),
        AutoMovieCoreVector3.distance(
          place(bones(t), "leftFoot"),
          place(bones(LAND), "leftFoot"),
        ),
      );
      assert.ok(now > 0.005 || travelled < 0.01, `it drags at ${t} s`);
    }
    assert.ok(
      AutoMovieCoreVector3.distance(
        place(bones(LAND), "leftFoot"),
        place(bones(END), "leftFoot"),
      ) < 0.002,
    );
    assert.deepEqual(
      part.contacts
        .filter(({ part }) => part === "leftFoot")
        .map(({ start, end }) => [start * END, end * END]),
      [
        [0, LEAVE],
        [LAND, END],
      ],
    );
  });

  test("lifts a planted foot from the leg it was shown on", () => {
    const { bones } = play({
      contacts: [
        foot("right"),
        { ...foot("left"), end: "leave" },
        { ...foot("left"), start: "land" },
      ],
      keys: [
        { time: "leave", posture: { joints: {} }, stop: true },
        { time: "land", posture: LUNGE },
      ],
      balance: "free",
    });
    const shin = (t: number): IAutoMovieQuaternion =>
      bones(t)[AutoMovieCoreBoneIndex.leftLowerLeg]!.worldRotation;
    const turns: number[] = Array.from(
      { length: 24 },
      (_, i) =>
        (AutoMovieCoreQuaternion.angle(
          shin(i * AutoMovieCoreVelocityDt),
          shin((i + 1) * AutoMovieCoreVelocityDt),
        ) *
          180) /
        Math.PI,
    );
    assert.ok(
      Math.max(...turns) < 5,
      `the shin turns ${turns.map((turn) => turn.toFixed(2)).join(" ")}`,
    );
  });

  test("strides along the entered heading past its target for a later posture", () => {
    const target = {
      type: "offset",
      of: { type: "place", name: "ankle", side: "left" },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    } as const;
    const { bones } = play({
      contacts: [
        foot("right"),
        { ...foot("left"), end: "leave" },
        {
          ...foot("left"),
          target: {
            type: "world",
            transform: {
              position: { ...place(entry(), "leftFoot"), y: 0 },
              rotation: target.transform.rotation,
            },
          },
          strideFor: "end",
          start: "land",
        },
      ],
      keys: [{ time: "end", posture: LUNGE }],
      balance: "free",
    });
    const step: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      place(bones(END), "leftFoot"),
      place(bones(0), "leftFoot"),
    );
    assert.ok(step.z < -0.2, `${step.z} m along the heading`);
    assert.ok(Math.abs(step.x) < 0.02, `${step.x} m across it`);
  });

  test("stands the centre at the stated share and publishes it", () => {
    const { bones, part } = play({
      contacts: [
        { ...foot("left"), load: { share: 0.9, start: "land" } },
        foot("right"),
      ],
      keys: [{ time: "land", posture: "entered" }],
    });
    const centre =
      AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(
        body.massModel,
      );
    const at: IAutoMovieResolvedBones = bones(LAND);
    const soles = prepareReadHumanFoot(body)(at);
    const inner = (side: "left" | "right"): number =>
      Math.min(...soles.base([side]).map(({ x }) => x));
    const least: number = 0.9 * inner("left") + 0.1 * inner("right");
    assert.ok(
      centre(at).x >= least - 0.001,
      `the centre stands at ${centre(at).x} m, short of ${least} m`,
    );
    assert.ok(centre(bones(0)).x < least, "the entry did not already stand so");
    assert.deepEqual(
      part.contacts
        .filter(({ part }) => part === "leftFoot")
        .map(({ load }) => load),
      [undefined, 0.9],
    );
  });

  test("bears on the entered supports until the first stated one opens", () => {
    const { bones, part } = play({
      contacts: [
        { ...foot("left"), target: ground("leftFoot"), start: "land" },
        { ...foot("right"), target: ground("rightFoot"), start: "land" },
      ],
    });
    assert.ok(
      AutoMovieCoreVector3.distance(
        place(bones(0.6), "leftFoot"),
        place(bones(0), "leftFoot"),
      ) < 0.002,
    );
    assert.equal(
      part.contacts.filter(({ start }) => start === 0).length,
      context.entry.supports.length,
    );
    assert.equal(
      part.events.filter(({ name }) => name.startsWith("support")).length,
      4,
    );
  });

  test("admits a zero-duration contact stated between the same two instants", () => {
    // A genuflection held no time lands and leaves the knee at one instant
    // (AutoMovieMotionHumanRitual.genuflect); its contact window is closed.
    const instant = support({
      contacts: [
        foot("left"),
        { ...foot("right"), start: "leave", end: "leave" },
      ],
    });
    assert.ok(instant.success);
    // A part that lands as the action ends bears for no time and still states
    // the place its swing arrives at (AutoMovieMotionHumanEveryday.kneel).
    const ending = support({
      contacts: [foot("left"), { ...foot("right"), start: "end" }],
    });
    assert.ok(ending.success);
    // A zero-length contact publishes no bearing window, only the place its
    // swing departs from or arrives at.
    assert.equal(instant.value.contacts.length, 1);
    assert.equal(ending.value.contacts.length, 1);
  });

  test("refuses shares that leave weight on nothing", () => {
    const result = support({
      contacts: [
        { ...foot("left"), load: { share: 0.3 } },
        { ...foot("right"), load: { share: 0.3 } },
      ],
    });
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.axis, "contacts[0].load.share");
  });

  test.each(["static", "free"] as const)(
    "leans the upper back onto a wall behind the soles (%s balance)",
    (balance) => {
      assert.ok(lean(1.3, balance).success);
    },
  );

  test("refuses a wall above the back's reach, at the contact's target", () => {
    // The target is the point the back's datum bears on, and planted soles
    // cannot lift that datum above standing: a lean only lowers it.
    const result = lean(1.45, "free");
    assert.ok(!result.success);
    assert.deepEqual(
      [...new Set(result.errors.map(({ axis }) => axis))],
      ["contacts[2].target"],
    );
  });

  /** Bear the upper back on a wall 0.2 m behind the soles, at a height. */
  function lean(
    height: number,
    balance: "static" | "free",
  ): ReturnType<typeof support> {
    // The wall's surface faces the body's back: its +Y turned onto +Z.
    const wall = {
      type: "world",
      transform: {
        position: { x: 0, y: height, z: -0.2 },
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    } as const;
    const leaned = { ...STOOD_POSTURE, pitch: -8 };
    return support({
      contacts: [
        foot("left"),
        foot("right"),
        { effector: { type: "back" }, target: wall, start: "leave", end: "land" },
      ],
      keys: [
        { time: "leave", posture: leaned, stop: true },
        { time: "land", posture: leaned, stop: true },
      ],
      balance,
    });
  }

  function foot(side: "left" | "right") {
    return { effector: { type: "foot", side } } as const;
  }

  /** The ground under an entered foot. */
  function ground(name: "leftFoot" | "rightFoot") {
    return {
      type: "world",
      transform: {
        position: { ...place(entry(), name), y: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    } as const;
  }

  function entry(): IAutoMovieResolvedBones {
    return posed(context.entry.posture);
  }

  function posed(posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones {
    return preparePoseBones(body)(
      prepareResolveHumanPosture(body)(posture).pose,
    );
  }

  function support(
    props: Omit<IAutoMovieMotionHumanBase.ISupport<Instant>, "phases">,
  ): ReturnType<typeof prepareHumanKeyedSupport<Instant>> {
    return prepareHumanKeyedSupport<Instant>(context, {
      ...props,
      phases: requireMotionValue(
        prepareAuthoredHumanPhaseSequenceResult(context, {
          phases: [
            { name: "stand", length: LEAVE, fixed: true, event: false },
            { name: "leave", length: LAND - LEAVE, fixed: true },
            { name: "land", length: END - LAND, fixed: true },
          ],
        }),
      ) as IAutoMovieMotionHumanBase.ISupport<Instant>["phases"],
    });
  }

  function play(
    props: Omit<IAutoMovieMotionHumanBase.ISupport<Instant>, "phases">,
  ): {
    part: IAutoMovieMotionHumanPreparedPart;
    bones: (t: number) => IAutoMovieResolvedBones;
  } {
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      support(props),
    );
    const read = evaluatorPrepareRead(body, {
      ...preparedMotion.of(part.tracks),
      end: END,
    });
    return {
      part,
      bones: (t) => posed(read(t, [], undefined, context.entry.posture)),
    };
  }
});

/** A bone's joint, world metres. */
function place(
  bones: IAutoMovieResolvedBones,
  bone: "leftFoot" | "rightFoot" | "hips",
): IAutoMovieVector3 {
  return bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
}
