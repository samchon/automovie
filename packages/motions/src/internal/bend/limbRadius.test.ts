import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { limbRadius } from "./limbRadius";

describe("limbRadius", () => {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  // A turn about +X by an angle, degrees.
  const aboutX = (degrees: number): IAutoMovieQuaternion => ({
    x: Math.sin((degrees * Math.PI) / 360),
    y: 0,
    z: 0,
    w: Math.cos((degrees * Math.PI) / 360),
  });
  // A body whose left forearm carries the shapes and whose hand joint sits at
  // the given rest translation in the forearm's frame.
  const body = (
    shapes: IAutoMoviePhysicalShape[],
    hand: IAutoMovieVector3 = { x: 0.25, y: 0, z: 0 },
    rotation: IAutoMovieQuaternion = IDENTITY,
  ): IAutoMovieMotionHumanBody => {
    const bones: unknown[] = [];
    bones[AutoMovieCoreBoneIndex.leftHand] = {
      rest: { translation: hand, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
    };
    const segment: IAutoMovieMotionHumanColliders.ISegment = {
      bone: "leftLowerArm",
      offset: { x: 0, y: 0, z: 0 },
      rotation,
      shapes,
    };
    return { bones, colliders: { segments: [segment] } } as unknown as IAutoMovieMotionHumanBody;
  };
  const base = { material: "skin", transform: { position: { x: 0.125, y: 0, z: 0 }, rotation: IDENTITY } };
  // A square prism along +X, half as wide as `half` across each face.
  const prism = (half: number): IAutoMoviePhysicalShape => ({
    ...base,
    id: "prism",
    kind: "hull",
    points: [-0.1, 0.1].flatMap((x: number) =>
      [-half, half].flatMap((y: number) => [-half, half].map((z: number) => ({ x, y, z })))),
  });

  test("reaches a square prism's edges, past its faces' half width", () => {
    // Its edges stand sqrt(2) times as far from the axis as its faces.
    assert.ok(nclose(limbRadius(body([prism(0.03)]), "leftLowerArm", "leftHand"), 0.03 * Math.SQRT2, 1e-12));
  });

  test("reads the same reach whatever the limb's twist about its axis", () => {
    for (const degrees of [17, 45, 90])
      assert.ok(nclose(
        limbRadius(body([prism(0.03)], undefined, aboutX(degrees)), "leftLowerArm", "leftHand"),
        0.03 * Math.SQRT2,
        1e-12,
      ));
  });

  test("measures from the axis toward the child's joint, not a fixed bone axis", () => {
    // The same prism with the hand straight below: the prism's length now
    // runs across the axis, so its far ends set the reach.
    const reach: number = limbRadius(body([prism(0.03)], { x: 0, y: -0.25, z: 0 }), "leftLowerArm", "leftHand");
    assert.ok(nclose(reach, Math.hypot(0.225, 0.03), 1e-12));
  });

  test("adds a sphere's and a capsule's radius to their centres' and ends' distance", () => {
    const sphere: IAutoMoviePhysicalShape = {
      ...base, id: "sphere", kind: "sphere", radius: 0.01,
      transform: { position: { x: 0.1, y: 0.02, z: 0 }, rotation: IDENTITY },
    };
    assert.ok(nclose(limbRadius(body([sphere]), "leftLowerArm", "leftHand"), 0.03, 1e-12));
    // A capsule along local Y stood across the axis by a quarter turn about X,
    // half-length 0.02: its ends lie 0.02 off the axis.
    const capsule: IAutoMoviePhysicalShape = {
      ...base, id: "capsule", kind: "capsule", radius: 0.015, halfLength: 0.02,
      transform: { position: { x: 0.1, y: 0, z: 0 }, rotation: aboutX(90) },
    };
    assert.ok(nclose(limbRadius(body([capsule]), "leftLowerArm", "leftHand"), 0.035, 1e-12));
    // Laid along the axis, the same capsule reaches only its radius.
    const along: IAutoMoviePhysicalShape = {
      ...capsule,
      transform: { position: { x: 0.1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } },
    };
    assert.ok(nclose(limbRadius(body([along]), "leftLowerArm", "leftHand"), 0.015, 1e-12));
  });

  test("reaches a box's corners and keeps the farthest of several shapes", () => {
    const box: IAutoMoviePhysicalShape = {
      ...base, id: "box", kind: "box", halfExtents: { x: 0.1, y: 0.02, z: 0.03 },
    };
    assert.ok(nclose(limbRadius(body([box]), "leftLowerArm", "leftHand"), Math.hypot(0.02, 0.03), 1e-12));
    assert.ok(nclose(limbRadius(body([box, prism(0.03)]), "leftLowerArm", "leftHand"), 0.03 * Math.SQRT2, 1e-12));
  });

  test("refuses a limb the body gives no collider", () => {
    assert.throws(() => limbRadius(body([prism(0.03)]), "rightLowerArm", "rightHand"));
  });
});
