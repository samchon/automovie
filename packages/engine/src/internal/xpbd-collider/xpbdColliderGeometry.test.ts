import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { prepareXpbdColliderGeometry } from "./prepareXpbdColliderGeometry";
import { readXpbdColliderBodyPose } from "./readXpbdColliderBodyPose";
import { readXpbdColliderBounds } from "./readXpbdColliderBounds";
import { readXpbdColliderRotation } from "./readXpbdColliderRotation";
import { readXpbdColliderTranslation } from "./readXpbdColliderTranslation";

describe("prepareXpbdColliderGeometry", () => {
  it("reads support in the supplied pose and keeps each placed read independent", () => {
    const geometry = prepareXpbdColliderGeometry(BOX);
    const first = geometry.support(POSE);
    const latest = geometry.support({
      position: { x: 11, y: 17, z: 32 },
      rotation: CYCLE,
    });
    const d: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

    assert.deepEqual(latest(d), { x: 23, y: 21, z: 33 });
    assert.deepEqual(first(d), { x: 22, y: 24, z: 31 });
  });

  it("computes and places an asymmetric hull's local enclosure", () => {
    const geometry = prepareXpbdColliderGeometry(HULL);
    assert.deepEqual(geometry.box, {
      centre: { x: 3, y: -1, z: -2 },
      half: { x: 2, y: 2, z: 3 },
    });
    assert.deepEqual(readXpbdColliderBounds(CYCLE, BODY_ORIGIN, geometry.box), {
      min: { x: 5, y: 21, z: 27 },
      max: { x: 11, y: 25, z: 31 },
    });
  });
});

describe("XPBD collider placement", () => {
  it("composes the shape in the body frame and binds the result to public bounds", () => {
    const world: XpbdWorldRuntime = new XpbdWorldRuntime(
      {
        gravity: BODY_ORIGIN,
        bodies: [],
        colliders: [],
        joints: [],
        timestep: 1 / 60,
        allowedError: 0.001,
        contactFrequency: 30,
        adoptJoint: () => {
          throw new Error("A lone collider has no joints");
        },
      },
      BODY_ORIGIN,
    );
    const body: AutoMovieEngineXpbdBody = world.createBody(true, POSE);
    assert.deepEqual(readXpbdColliderBodyPose(body), POSE);
    assert.deepEqual(readXpbdColliderTranslation(body, BOX), {
      x: 14,
      y: 22,
      z: 27,
    });
    assert.deepEqual(readXpbdColliderRotation(body, BOX), CYCLE);

    const collider: AutoMovieEngineXpbdCollider = world.createCollider(
      body,
      BOX,
      0,
      0,
      false,
    );
    assert.deepEqual([body.handle, collider.handle], [0, 1]);
    assert.deepEqual(collider.bounds(), {
      min: { x: 6, y: 20, z: 23 },
      max: { x: 22, y: 24, z: 31 },
    });
    body.setTranslation({ x: 11, y: 17, z: 32 });
    assert.deepEqual(collider.bounds(), {
      min: { x: 7, y: 17, z: 25 },
      max: { x: 23, y: 21, z: 33 },
    });
  });
});

const BODY_ORIGIN: IAutoMovieVector3 = { x: 10, y: 20, z: 30 };
const CYCLE: IAutoMovieQuaternion = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
const POSE: IAutoMovieRigidTransform = { position: BODY_ORIGIN, rotation: CYCLE };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const BOX: IAutoMoviePhysicalShapeBox = {
  id: "box",
  kind: "box",
  material: "solid",
  transform: { position: { x: 2, y: -3, z: 4 }, rotation: IDENTITY },
  halfExtents: { x: 2, y: 4, z: 8 },
};
const HULL: IAutoMoviePhysicalShapeHull = {
  id: "hull",
  kind: "hull",
  material: "solid",
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
  points: [
    { x: 1, y: -3, z: -5 },
    { x: 5, y: -3, z: -5 },
    { x: 1, y: 1, z: -5 },
    { x: 1, y: -3, z: 1 },
  ],
};
