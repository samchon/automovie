import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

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
    assert.ok(Math.abs(step.y) < 0.002);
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
