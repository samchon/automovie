import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanFrame as Frame,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const TOLERANCE: number = AutoMovieEngineFilmTolerance.REFINEMENT;

/**
 * Read carry places from the displayed hips, chest and neutral carry grips.
 *
 * Scenarios:
 * 1. Both hip seats track known opposite points of a pelvis collider.
 * 2. The box centre tracks the mean of the neutral grips as the trunk tips
 *    and turns, even while the authored arm joints take a different pose.
 * 3. An absent hip side, a sided box and a leg at either place refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify the attachment, axes and parameter refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Prepared Frame reads an in-memory carrier at two action seconds through its public entry.
 * @evidence contracts/development/testing.md#independent-expectations A box collider gives the pelvis-local seat points by its extents, and independent link and carry reads fix the chest axes and grip midpoint.
 */
export async function test_motions_authoring_frame_place_carry(): Promise<void> {
  const fixture: IAutoMovieMotionHumanBody = await humanFixtureBody(
    "m-average",
  );
  const body: IAutoMovieMotionHumanBody = {
    ...fixture,
    colliders: {
      ...fixture.colliders,
      segments: [
        ...fixture.colliders.segments.filter((segment) => segment.bone !== "hips"),
        {
          bone: "hips",
          offset: { x: 0, y: 0.03, z: -0.02 },
          rotation: AutoMovieEngineQuaternion.identity(),
          shapes: [
            {
              id: "pelvis",
              material: "skin",
              kind: "box",
              halfExtents: { x: 0.16, y: 0.09, z: 0.1 },
              transform: {
                position: ZERO,
                rotation: AutoMovieEngineQuaternion.identity(),
              },
            },
          ],
        },
      ],
    },
  };
  const rest: IAutoMovieMotionHumanPosture = {
    root: ZERO,
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const moving: IAutoMovieMotionHumanPosture = {
    ...rest,
    root: { x: 1.2, y: 0.16, z: -0.7 },
    yaw: 57,
    pitch: 11,
    roll: -9,
    joints: {
      hips: [12, 8, -5],
      chest: [18, 7, -13],
      leftUpperArm: [40, 45, 0],
      rightLowerArm: [68, 0, 0],
    },
  };
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}, { posture: rest, offset: 3 }),
    carrier: {
      name: "posed",
      posture: (t) => (t < 0.5 ? rest : moving),
      frame: () => {
        throw new Error("A posed place reads the carrier's posture");
      },
    },
    beneath: [
      prepareHumanPart({
        tracks: [
          {
            type: "posture",
            name: "posed",
            slot: 0,
            over: false,
            channels: ["root", "trunk", "leftArm", "rightArm"],
            driven: ["root", "trunk", "leftArm", "rightArm"],
            start: 0.5,
            end: 1,
            read: () => moving,
          },
        ],
      }),
    ],
  };
  const read = (target: IAutoMovieMotionFrameTarget) =>
    Frame.prepareAt(context, { target });
  const hips = read({ type: "link", link: "hips" });
  const chest = read({ type: "link", link: "chest" });
  const box = read({ type: "place", name: "boxCarry" });
  const seats = SIDES.map((side) =>
    read({ type: "place", name: "hipSeat", side }),
  );
  const grips = SIDES.map((side) =>
    read({ type: "place", name: "carry", side }),
  );
  TestValidator.predicate(
    "the carrier turns the displayed chest",
    !qclose(chest(0.75).rotation, chest(0).rotation),
  );
  for (const t of [0.75, 0]) {
    const pelvis: IAutoMovieRigidTransform = hips(t);
    const trunk: IAutoMovieRigidTransform = chest(t);
    for (const [i, side] of SIDES.entries()) {
      const seat: IAutoMovieRigidTransform = seats[i]!(t);
      const expected: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(pelvis)(
        {
          x: side === "left" ? 0.16 : -0.16,
          y: 0.12,
          z: -0.02,
        },
      );
      TestValidator.predicate(
        `${side} pelvis surface at ${t}`,
        vclose(seat.position, expected, TOLERANCE) &&
          qclose(seat.rotation, trunk.rotation),
      );
    }
    const found: IAutoMovieRigidTransform = box(t);
    const left: IAutoMovieVector3 = grips[0]!(t).position;
    const right: IAutoMovieVector3 = grips[1]!(t).position;
    const midpoint: IAutoMovieVector3 = {
      x: (left.x + right.x) / 2,
      y: (left.y + right.y) / 2,
      z: (left.z + right.z) / 2,
    };
    TestValidator.predicate(
      `box midpoint and chest axes at ${t}`,
      vclose(found.position, midpoint, TOLERANCE) &&
        qclose(found.rotation, trunk.rotation),
    );
  }
  const invalid: readonly (readonly [IAutoMovieMotionFrameTarget, string])[] = [
    [{ type: "place", name: "hipSeat" }, "target.side"],
    [{ type: "place", name: "boxCarry", side: "left" }, "target.side"],
    [
      { type: "place", name: "hipSeat", side: "right", limb: "leg" },
      "target.limb",
    ],
    [{ type: "place", name: "boxCarry", limb: "leg" }, "target.limb"],
  ];
  for (const [target, axis] of invalid)
    TestValidator.equals(
      `invalid carry place ${JSON.stringify(target)}`,
      captureRefusal(AutoMovieMotionHumanRefusal, () => read(target)(0))?.axis,
      axis,
    );
}
