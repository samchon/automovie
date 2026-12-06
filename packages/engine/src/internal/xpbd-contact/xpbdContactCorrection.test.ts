import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { groupXpbdContactManifolds } from "./groupXpbdContactManifolds";
import { prepareCorrectXpbdContactRow } from "./prepareCorrectXpbdContactRow";
import { prepareSolveXpbdContactPositions } from "./prepareSolveXpbdContactPositions";
import { prepareSolveXpbdContactVelocities } from "./prepareSolveXpbdContactVelocities";

describe("prepareCorrectXpbdContactRow", () => {
  it("releases at most the prior unilateral multiplier", () => {
    const first: AutoMovieEngineXpbdBody = collider(0, 0, true).body;
    const second: AutoMovieEngineXpbdBody = collider(1, 0.75, false).body;
    const correct: ReturnType<typeof prepareCorrectXpbdContactRow> =
      prepareCorrectXpbdContactRow(2, 0.5);
    const released: number = correct(
      undefined,
      first,
      second,
      vector(-1),
      -2,
      ORIGIN,
      ORIGIN,
      0.125,
    );
    assert.equal(released, -0.125);
    assert.deepEqual(first.center, vector(0.125));
    assert.deepEqual(second.center, vector(0.75));
  });
});

describe("prepareSolveXpbdContactPositions", () => {
  it("resolves a quarter metre overlap by the compliant inverse mass", () => {
    const point: AutoMovieEngineXpbdWorld.IContact = contact();
    const correct: ReturnType<typeof prepareSolveXpbdContactPositions> =
      prepareSolveXpbdContactPositions(0.5, 0, 1 / Math.PI);

    correct([[point]]);

    // Inverse mass and scaled compliance are both one, so the correction is
    // half the penetration, directed away from the fixed second body.
    assert.equal(point.separation, -0.25);
    assert.equal(point.normalLambda, 0.125);
    assert.deepEqual(point.a.body.center, vector(-0.125));
    assert.deepEqual(point.b.body.center, vector(0.75));
  });
});

describe("prepareSolveXpbdContactVelocities", () => {
  it("replaces the closing speed with the specified restitution", () => {
    const point: AutoMovieEngineXpbdWorld.IContact = contact();
    point.a.body.velocity = vector(2);
    point.approach = 2;
    point.restitution = 0.5;
    point.normalLambda = 0.125;
    const correct: ReturnType<typeof prepareSolveXpbdContactVelocities> =
      prepareSolveXpbdContactVelocities(0.5, 0);

    correct([[point]]);
    correct([[point]]);

    assert.deepEqual(point.a.body.velocity, vector(-1));
    assert.deepEqual(point.b.body.velocity, ORIGIN);
    assert.equal(point.velocityImpulse, 3);
  });
});

describe("groupXpbdContactManifolds", () => {
  it("keeps responding points together and omits sensor pairs", () => {
    const first: AutoMovieEngineXpbdWorld.IContact = contact();
    const next: AutoMovieEngineXpbdWorld.IContact = { ...first };
    const sensor: AutoMovieEngineXpbdWorld.IContact = {
      ...first,
      a: collider(2, 0, true, true),
      pair: 1,
    };
    const last: AutoMovieEngineXpbdWorld.IContact = { ...first, pair: 2 };

    const patches: AutoMovieEngineXpbdWorld.IContact[][] =
      groupXpbdContactManifolds([first, next, sensor, last]);

    assert.deepEqual(patches, [[first, next], [last]]);
    assert.equal(patches[0]?.[1], next);
    assert.equal(patches[1]?.[0], last);
  });
});

const ORIGIN: IAutoMovieVector3 = vector(0);
const ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const SPHERE: IAutoMoviePhysicalShapeSphere = {
  kind: "sphere",
  id: "sphere",
  material: "solid",
  radius: 0.5,
  transform: { position: ORIGIN, rotation: ROTATION },
};

function collider(
  handle: number,
  centre: number,
  dynamic: boolean,
  sensor: boolean = false,
): AutoMovieEngineXpbdCollider {
  const world: XpbdWorldRuntime = new XpbdWorldRuntime(
    {
      gravity: ORIGIN,
      bodies: [],
      colliders: [],
      joints: [],
      timestep: 1 / 60,
      allowedError: 0.001,
      contactFrequency: 30,
      adoptJoint: () => {
        throw new Error("Isolated colliders have no joints");
      },
    },
    ORIGIN,
  );
  world.resume(handle);
  const body: AutoMovieEngineXpbdBody = world.createBody(dynamic, {
    position: vector(centre),
    rotation: ROTATION,
  });
  body.setMass(1, ORIGIN, { x: 1, y: 1, z: 1 }, ROTATION);
  body.freezeInverseInertia();
  world.resume(handle);
  return world.createCollider(body, SPHERE, 0, 0, sensor);
}

function contact(): AutoMovieEngineXpbdWorld.IContact {
  return {
    a: collider(0, 0, true),
    b: collider(1, 0.75, false),
    pair: 0,
    normal: vector(1),
    localA: vector(0.5),
    localB: vector(-0.5),
    friction: 0,
    restitution: 0,
    normalLambda: 0,
    tangentLambda: vector(0),
    tangentImpulse: 0,
    frictionImpulse: vector(0),
    twistRadius: 0,
    twistLambda: 0,
    twistImpulse: 0,
    approach: 0,
    separation: -0.25,
    detected: -0.25,
    velocityImpulse: 0,
  };
}

function vector(x: number): IAutoMovieVector3 {
  return { x, y: 0, z: 0 };
}
