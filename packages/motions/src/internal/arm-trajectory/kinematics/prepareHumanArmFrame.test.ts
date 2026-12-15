import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareTouchPartnerRest } from "../../partner-contact/prepareTouchPartnerRest";
import { mirroredOthers } from "../human-arm-mirror/mirroredOthers";
import { HUMAN_ARM_DIMENSIONS } from "./HUMAN_ARM_DIMENSIONS";
import type { IHumanArmBase } from "./IHumanArmBase";
import type { IHumanArmHeld } from "./IHumanArmHeld";
import { prepareHumanArmFrame } from "./prepareHumanArmFrame";
import { prepareHumanArmHeld } from "./prepareHumanArmHeld";
import { prepareHumanArmSetup } from "./prepareHumanArmSetup";

const IDENTITY: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };

function box(id: string): IAutoMoviePhysicalShapeBox {
  return {
    kind: "box",
    id,
    material: "leather",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    halfExtents: { x: 1 / 16, y: 1 / 32, z: 1 / 8 },
  };
}

describe("prepareHumanArmFrame", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(body, "right");
  const frame: ReturnType<typeof prepareHumanArmFrame> = prepareHumanArmFrame(setup, true);
  const other: IAutoMovieMotionHumanColliders.IPlaced = {
    bone: "hips",
    pose: { position: { x: 0, y: 1, z: 2 }, rotation: IDENTITY },
    shapes: [box("other")],
  };
  const external: IAutoMovieMotionHumanColliders.IExternal = {
    subject: "bench",
    part: "seat",
    pose: { position: { x: 0, y: 1, z: -2 }, rotation: IDENTITY },
    shapes: [box("bench")],
  };
  const base: IHumanArmBase = {
    pose: { skeleton: body.skeleton.id, root: null, joints: [] },
    others: [other],
    externals: [external],
  };
  // A shoe-sized box hanging below the palm, rotated a quarter turn about x.
  const held: IHumanArmHeld = prepareHumanArmHeld({
    pose: {
      position: { x: 0, y: -1 / 8, z: 1 / 16 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
    shapes: [box("shoe")],
  });
  const plain: IAutoMovieMotionHumanArmGeometry.IFrame = frame(base);
  const carried: IAutoMovieMotionHumanArmGeometry.IFrame = frame(base, undefined, held);
  const part: number = body.tangle.parts.length + 2;

  test("a partner's upper arm contributes interior probes in either handedness", () => {
    const placed = prepareTouchPartnerRest(
      body, ["rightUpperArm"], "chestLeft", body.measure.hand,
    )(preparePoseBones(body)(base.pose))();
    const partner: IHumanArmBase = {
      pose: base.pose,
      others: [...placed.clear, ...placed.rests],
    };
    const shoulder: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.rightUpperArm]!;
    const elbow: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.rightLowerArm]!;
    for (const mirror of [false, true]) {
      const input: IHumanArmBase = mirror
        ? { ...partner, ...mirroredOthers(partner) }
        : partner;
      const probes = frame(input).body.filter((probe) =>
        probe.part >= body.tangle.parts.length &&
        probe.bone === (mirror ? "leftUpperArm" : "rightUpperArm"),
      );
      for (const ratio of [0.25, 0.5, 0.75]) {
        const expected: IAutoMovieVector3 = {
          x: (mirror ? -1 : 1) * (shoulder.x + ratio * (elbow.x - shoulder.x)),
          y: shoulder.y + ratio * (elbow.y - shoulder.y),
          z: shoulder.z + ratio * (elbow.z - shoulder.z),
        };
        assert.ok(probes.some(({ point }) => vclose(point, expected, 1e-12)));
      }
    }
  });

  test("nothing held reads the frame it always read", () => {
    assert.deepStrictEqual(frame(base, undefined, undefined), plain);
  });

  test("the held object is one more hand collider, its part after every obstacle's", () => {
    assert.deepStrictEqual(carried.colliders.slice(0, -1), plain.colliders);
    assert.deepStrictEqual(carried.colliders.at(-1), {
      owner: "hand",
      bone: "rightHand",
      part,
      pose: held.collider.pose,
      shapes: held.collider.shapes,
    });
    assert.ok(carried.shapes.every((shape) => shape.part < part));
  });

  test("its corners are the hand's probes after the arm's own", () => {
    assert.deepStrictEqual(carried.surface.slice(0, plain.surface.length), plain.surface);
    assert.deepStrictEqual(
      carried.surface.slice(plain.surface.length),
      held.probes.map((point, corner) => ({
        point,
        owner: "hand",
        bone: "rightHand",
        segment: part,
        corner,
      })),
    );
  });

  test("the hand's reach covers it, and the obstacles and joints read are unchanged", () => {
    assert.ok(carried.reach.hand >= held.far);
    assert.ok(carried.reach.hand >= plain.reach.hand);
    assert.deepStrictEqual(
      [carried.reach.upper, carried.reach.lower, carried.bounds.upper, carried.bounds.lower],
      [plain.reach.upper, plain.reach.lower, plain.bounds.upper, plain.bounds.lower],
    );
    assert.deepStrictEqual(
      [carried.shapes, carried.related, carried.resting, carried.parent, carried.tip],
      [plain.shapes, plain.related, plain.resting, plain.parent, plain.tip],
    );
    // A longer hand keeps every body corner the bare hand came near.
    const near = new Set(carried.body.map((c) => `${c.part}:${c.corner}`));
    assert.ok(plain.body.every((c) => near.has(`${c.part}:${c.corner}`)));
  });

  test("the hand's frame places the held object at its offset, to the bit", () => {
    const coordinates: number[] = new Array<number>(HUMAN_ARM_DIMENSIONS).fill(0);
    coordinates[3] = 60;
    const placed: IAutoMovieMotionHumanArmGeometry.IPlaced =
      preparePlaceHumanArm(setup)(carried)(coordinates);
    const hand = AutoMovieCoreRigidTransform.preparePoint({
      position: placed.wrist,
      rotation: placed.hand,
    });
    assert.deepStrictEqual(
      placed.probes.slice(-held.probes.length),
      held.probes.map((local) => [hand(local), 0]),
    );
  });
});
