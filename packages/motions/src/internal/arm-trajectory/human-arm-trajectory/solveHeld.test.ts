import {
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import {
  assert,
  describe,
  test,
} from "../../../../../../test/src/support/unit";
import { prepareEncodeHumanArm } from "../../arm-placement/prepareEncodeHumanArm";
import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { prepareHumanArmFrame } from "../kinematics/prepareHumanArmFrame";
import { prepareHumanArmHeld } from "../kinematics/prepareHumanArmHeld";
import { prepareHumanArmSetup } from "../kinematics/prepareHumanArmSetup";
import type { IAdmittedHumanArmTrajectory } from "../solver/IAdmittedHumanArmTrajectory";
import { prepareAdmittedHumanArmTrajectory } from "../solver/prepareAdmittedHumanArmTrajectory";
import type { IProblem } from "./IProblem";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const START: IAutoMovieMotionHumanArmClearance.IArm = {
  upper: [10, 25, 0],
  lower: [70, 0, -20],
  hand: [0, 0, 0],
};

const END: IAutoMovieMotionHumanArmClearance.IArm = {
  upper: [10, 55, 0],
  lower: [70, 0, -20],
  hand: [0, 0, 0],
};

function box(id: string, half: number): IAutoMoviePhysicalShapeBox {
  return {
    kind: "box",
    id,
    material: "leather",
    transform: { position: ZERO, rotation: IDENTITY },
    halfExtents: { x: half, y: half, z: half },
  };
}

describe("held attached body trajectory admission (#4671 need 2)", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: ReturnType<typeof prepareHumanArmSetup> = prepareHumanArmSetup(
    body,
    "right",
  );
  const encode: ReturnType<typeof prepareEncodeHumanArm> =
    prepareEncodeHumanArm(setup);
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const emptyBase: IProblem["bases"][number] = { pose, others: [] };
  const frameAt: ReturnType<typeof prepareHumanArmFrame> = prepareHumanArmFrame(
    setup,
    true,
  );
  const bareFrame: ReturnType<typeof frameAt> = frameAt(emptyBase);

  // A held box 0.28 m perpendicular to the wrist-to-fingertip axis: clear of
  // the bare arm itself, sweeping along an arc between START and END.
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(bareFrame.tip, { x: 0, y: 0, z: 1 }),
  );
  const offset: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.scale(across, 0.28),
    rotation: IDENTITY,
  };
  const held: IAutoMovieMotionHumanColliders.IFramed = {
    pose: offset,
    shapes: [box("held-shoe", 0.04)],
  };

  const placeHeld: ReturnType<typeof preparePlaceHumanArm> =
    preparePlaceHumanArm(setup);
  const startPlaced: ReturnType<ReturnType<typeof placeHeld>> =
    placeHeld(bareFrame)(encode(START));
  const endPlaced: ReturnType<ReturnType<typeof placeHeld>> =
    placeHeld(bareFrame)(encode(END));
  const midArm: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [10, 40, 0],
    lower: [70, 0, -20],
    hand: [0, 0, 0],
  };
  const midPlaced: ReturnType<ReturnType<typeof placeHeld>> =
    placeHeld(bareFrame)(encode(midArm));

  function heldCenter(placed: typeof startPlaced): IAutoMovieVector3 {
    return AutoMovieEngineRigidTransform.preparePoint({
      position: placed.wrist,
      rotation: placed.hand,
    })(offset.position);
  }

  const midCenter: IAutoMovieVector3 = heldCenter(midPlaced);

  // A fixed capsule directly across the held box's midpoint path, clear of
  // both key poses and clear of the bare arm throughout the sweep.
  const capsule: IAutoMovieMotionHumanColliders.IPlaced = {
    bone: "hips",
    pose: { position: midCenter, rotation: IDENTITY },
    shapes: [
      {
        kind: "capsule",
        id: "fixed-post",
        material: "wood",
        transform: { position: ZERO, rotation: IDENTITY },
        radius: 0.03,
        halfLength: 0.02,
      },
    ],
  };

  test("refuses a held box sweeping across a fixed capsule between two clear keys while admitting the bare arm", () => {
    const startGap: number = AutoMovieEngineVector3.distance(
      heldCenter(startPlaced),
      midCenter,
    );
    const endGap: number = AutoMovieEngineVector3.distance(
      heldCenter(endPlaced),
      midCenter,
    );
    assert.ok(startGap > 0.1 && endGap > 0.1);

    const endSite: NonNullable<IProblem["arms"][number]["sites"][number]> = {
      point: endPlaced.wrist,
      contact: ZERO,
      rotation: endPlaced.hand,
      disc: 0.001,
    };
    const times: readonly number[] = [0, 0.5, 1];
    const base: IProblem["bases"][number] = { pose, others: [capsule] };
    const bareProblem: IProblem = {
      body,
      times,
      bases: [base, base, base],
      arms: [
        {
          side: "right",
          rest: START,
          back: END,
          sites: [undefined, undefined, endSite],
        },
      ],
      ratio: (seconds: number): number => seconds,
    };
    const heldProblem: IProblem = {
      ...bareProblem,
      arms: [
        {
          side: "right",
          rest: START,
          back: END,
          sites: [undefined, undefined, endSite],
          held,
        },
      ],
    };

    const bare: IAdmittedHumanArmTrajectory =
      prepareAdmittedHumanArmTrajectory(bareProblem, [[undefined, undefined, END]]);
    const carried: IAdmittedHumanArmTrajectory =
      prepareAdmittedHumanArmTrajectory(heldProblem, [[undefined, undefined, END]]);

    assert.equal(bare.admitted, true);
    assert.equal(carried.admitted, false);
  });

  test("places the held object at displayedHand(t) * offset bit-exact in forward, reverse, and shuffled reads", () => {
    const carried: ReturnType<typeof prepareHumanArmHeld> =
      prepareHumanArmHeld(held);
    assert.ok(carried !== undefined);
    const keys: readonly IAutoMovieMotionHumanArmClearance.IArm[] = [
      START,
      midArm,
      END,
      { upper: [10, 32, 0], lower: [70, 0, -20], hand: [0, 0, 0] },
      { upper: [10, 48, 0], lower: [70, 0, -20], hand: [0, 0, 0] },
    ];
    const hands: readonly IAutoMovieRigidTransform[] = keys.map(
      (arm: IAutoMovieMotionHumanArmClearance.IArm): IAutoMovieRigidTransform => {
        const placed: ReturnType<ReturnType<typeof placeHeld>> =
          placeHeld(bareFrame)(encode(arm));
        return { position: placed.wrist, rotation: placed.hand };
      },
    );

    function readAt(index: number): IAutoMovieRigidTransform {
      return AutoMovieEngineRigidTransform.prepareCompose(hands[index]!)(
        carried!.collider.pose,
      );
    }

    const forward: readonly IAutoMovieRigidTransform[] = keys.map(
      (_: IAutoMovieMotionHumanArmClearance.IArm, i: number): IAutoMovieRigidTransform =>
        readAt(i),
    );
    const expected: readonly IAutoMovieRigidTransform[] = hands.map(
      (hand: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.prepareCompose(hand)(offset),
    );
    for (let i: number = 0; i < keys.length; ++i)
      assert.deepStrictEqual(forward[i], expected[i]);

    for (let i: number = keys.length - 1; i >= 0; --i)
      assert.deepStrictEqual(readAt(i), forward[i]);

    for (const index of [3, 0, 4, 1, 2])
      assert.deepStrictEqual(readAt(index), forward[index]);
  });
});
