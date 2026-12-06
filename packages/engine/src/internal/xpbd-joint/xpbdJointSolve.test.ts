import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import type { IXpbdLoopMotorRow } from "./IXpbdLoopMotorRow";
import { prepareXpbdJointAnchorArm } from "./prepareXpbdJointAnchorArm";
import { prepareXpbdJointPlace } from "./prepareXpbdJointPlace";
import { prepareXpbdLoopMotorClamp } from "./prepareXpbdLoopMotorClamp";

describe("XPBD joint placement", () => {
  it("reads a prepared anchor about the current mass centre and orientation", () => {
    const body: AutoMovieEngineXpbdBody = makeBody(runtime());
    body.centerOfMass = { x: 1, y: 2, z: 3 };
    const read = prepareXpbdJointAnchorArm(body, { x: 5, y: 7, z: 11 });
    assert.deepEqual(read(), { x: 4, y: 5, z: 8 });
    body.orientation = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
    assert.deepEqual(read(), { x: 8, y: 4, z: 5 });
  });

  it("places a permitted free-axis change from the parent's live pose", () => {
    const world: XpbdWorldRuntime = runtime();
    const parent: AutoMovieEngineXpbdBody = makeBody(world);
    const child: AutoMovieEngineXpbdBody = makeBody(world);
    const joint: AutoMovieEngineXpbdJoint = world.createJoint(
      PIVOT,
      parent,
      child,
    );
    assert.deepEqual([parent.handle, child.handle, joint.handle], [0, 1, 2]);
    const place = prepareXpbdJointPlace(joint);
    parent.center = { x: 2, y: 4, z: 8 };
    const relation = { relative: IDENTITY, gap: { x: 1, y: 2, z: 3 } };
    place(relation, [0.5]);
    assert.deepEqual(child.center, { x: 3, y: 6, z: 11 });
    assert(Math.abs(child.orientation.z - Math.sin(0.25)) < 1e-12);
    assert(Math.abs(child.orientation.w - Math.cos(0.25)) < 1e-12);
    child.dynamic = false;
    place(relation, [-0.5]);
    assert(Math.abs(child.orientation.z - Math.sin(0.25)) < 1e-12);
  });
});

describe("prepareXpbdLoopMotorClamp", () => {
  it("holds each newly capped direction and leaves admitted or already held rows as they were", () => {
    const row: IXpbdLoopMotorRow = {
      axis: { x: 1, y: 0, z: 0 },
      motor: { speed: 1, damping: 1, maximumTorque: 8, reverseTorque: 4 },
    };
    assert.deepEqual(
      prepareXpbdLoopMotorClamp(0.5)(
        [row, row, row, row],
        [null, null, null, 7],
        [0, 0, 0, 5, -3, 4, -30],
      ),
      [4, -2, null, 7],
    );
  });
});

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const FRAME: IAutoMovieRigidTransform = { position: ZERO, rotation: IDENTITY };
const PIVOT: IAutoMoviePhysicalJoint = {
  id: "pivot",
  parent: "base",
  child: "link",
  parentFrame: FRAME,
  childFrame: FRAME,
  axes: [
    {
      axis: "z",
      channel: "pivot",
      minimum: -1,
      maximum: 1,
      stiffness: 0,
      damping: 0,
      maximumTorque: 1,
    },
  ],
};

/** An empty world runtime whose joints stay unadopted, as a bare joint is. */
function runtime(): XpbdWorldRuntime {
  return new XpbdWorldRuntime(
    {
      gravity: ZERO,
      bodies: [],
      colliders: [],
      joints: [],
      timestep: 1 / 60,
      allowedError: 0.001,
      contactFrequency: 30,
      adoptJoint: (): void => undefined,
    },
    ZERO,
  );
}

function makeBody(world: XpbdWorldRuntime): AutoMovieEngineXpbdBody {
  return world.createBody(true, FRAME);
}
