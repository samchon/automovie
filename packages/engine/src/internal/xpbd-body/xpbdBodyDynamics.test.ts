import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { addXpbdBodyPointForce } from "./addXpbdBodyPointForce";
import { applyXpbdBodyPointImpulse } from "./applyXpbdBodyPointImpulse";
import { freezeXpbdBodyInverseInertia } from "./freezeXpbdBodyInverseInertia";
import { prepareXpbdBodyInverseInertia } from "./prepareXpbdBodyInverseInertia";
import { prepareXpbdBodyWorldInertia } from "./prepareXpbdBodyWorldInertia";
import { readXpbdBodyFrozenInverseInertia } from "./readXpbdBodyFrozenInverseInertia";
import { readXpbdBodyInverseMass } from "./readXpbdBodyInverseMass";
import { readXpbdBodyPointVelocity } from "./readXpbdBodyPointVelocity";

describe("XPBD body inertia", () => {
  it("maps rotated principal moments and holds the frozen inverse for a substep", () => {
    const cycle: IAutoMovieQuaternion = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
    const body: AutoMovieEngineXpbdBody = create(cycle);
    body.inertia = { x: 2, y: 4, z: 0 };
    const v: IAutoMovieVector3 = { x: 8, y: 4, z: 12 };
    assert.deepEqual(prepareXpbdBodyInverseInertia(body)(v), { x: 0, y: 2, z: 3 });
    assert.deepEqual(prepareXpbdBodyWorldInertia(body)(v), { x: 0, y: 8, z: 48 });
    freezeXpbdBodyInverseInertia(body);
    body.orientation = IDENTITY;
    assert.deepEqual(prepareXpbdBodyInverseInertia(body)(v), { x: 4, y: 1, z: 0 });
    assert.deepEqual(readXpbdBodyFrozenInverseInertia(body, v), { x: 0, y: 2, z: 3 });

    body.dynamic = false;
    assert.deepEqual(readXpbdBodyFrozenInverseInertia(body, v), ZERO);
    assert.deepEqual(prepareXpbdBodyInverseInertia(body)(v), ZERO);
  });

  it("admits inverse mass only for a dynamic body with positive mass", () => {
    const body: AutoMovieEngineXpbdBody = create(IDENTITY);
    assert.equal(readXpbdBodyInverseMass(body), 0);
    body.bodyMass = 4;
    assert.equal(readXpbdBodyInverseMass(body), 1 / 4);
    body.dynamic = false;
    assert.equal(readXpbdBodyInverseMass(body), 0);
  });
});

describe("XPBD point forces and impulses", () => {
  it("uses the centre as the lever-arm origin and refuses kinematic impulses", () => {
    const body: AutoMovieEngineXpbdBody = create(IDENTITY);
    body.bodyMass = 2;
    body.inertia = { x: 2, y: 4, z: 8 };
    body.velocity = { x: 1, y: 2, z: 3 };
    body.angularVelocity = { x: 0, y: 0, z: 2 };
    const point: IAutoMovieVector3 = { x: 12, y: 20, z: 30 };
    assert.deepEqual(readXpbdBodyPointVelocity(body, point), { x: 1, y: 6, z: 3 });

    addXpbdBodyPointForce(body, { x: 0, y: 3, z: 0 }, point);
    assert.deepEqual(body.force, { x: 0, y: 3, z: 0 });
    assert.deepEqual(body.torque, { x: 0, y: 0, z: 6 });
    const impulse: IAutoMovieVector3 = { x: 0, y: 4, z: 0 };
    applyXpbdBodyPointImpulse(body, impulse, point);
    assert.deepEqual(body.velocity, { x: 1, y: 4, z: 3 });
    assert.deepEqual(body.angularVelocity, { x: 0, y: 0, z: 3 });

    body.dynamic = false;
    applyXpbdBodyPointImpulse(body, impulse, point);
    assert.deepEqual(body.velocity, { x: 1, y: 4, z: 3 });
    assert.deepEqual(body.angularVelocity, { x: 0, y: 0, z: 3 });
  });
});

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ORIGIN: IAutoMovieVector3 = { x: 10, y: 20, z: 30 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The first, dynamic body of an empty world runtime, at `ORIGIN`. */
function create(rotation: IAutoMovieQuaternion): AutoMovieEngineXpbdBody {
  return new XpbdWorldRuntime(
    {
      gravity: ZERO,
      bodies: [],
      colliders: [],
      joints: [],
      timestep: 1 / 60,
      allowedError: 0.001,
      contactFrequency: 30,
      adoptJoint: () => {
        throw new Error("A lone body has no joints");
      },
    },
    ZERO,
  ).createBody(true, { position: ORIGIN, rotation });
}
