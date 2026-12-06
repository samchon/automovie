import type { IAutoMoviePhysicalShapeSphere, IAutoMovieVector3 } from "@automovie/interface";

import { assert, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { combineXpbdArticulationContactResponse } from "./combineXpbdArticulationContactResponse";
import { commitXpbdArticulationSupport } from "./commitXpbdArticulationSupport";

it("combines row responses and records normal and tangent impulses once", () => {
  const contact: AutoMovieEngineXpbdWorld.IContact = contactPoint();
  const row: AutoMovieEngineXpbdArticulation.IRow = {
    state: 0,
    point: ORIGIN,
    direction: { x: 0, y: 1, z: 0 },
    velocity: 0,
    contact,
  };
  const set: AutoMovieEngineXpbdArticulation.ISet = {
    rows: [row, { ...row, direction: { x: 1, y: 0, z: 0 } }, { ...row, direction: { x: 0, y: 0, z: 1 } }],
    patches: [
      {
        friction: 1,
        normal: 0,
        prior: { first: 0, second: 0 },
        normals: [0],
        tangents: [1, 2],
      },
    ],
  };
  const result: AutoMovieEngineXpbdArticulation.IHeld =
    combineXpbdArticulationContactResponse(
      { change: [[2]], rates: [[4]] },
      [
        { change: [[1]], rates: [[0]] },
        { change: [[0]], rates: [[2]] },
        { change: [[-1]], rates: [[-1]] },
      ],
      [1, 3, 4],
      set,
    );

  assert.deepEqual(result.response, { change: [[-1]], rates: [[6]] });
  assert.deepEqual(
    result.records.map(({ contact, impulse, normal }) => [contact, impulse, normal]),
    [[contact, 1, true], [contact, 5, false]],
  );
  assert.equal(contact.velocityImpulse, 0.25);
  assert.equal(contact.tangentImpulse, 0.5);

  commitXpbdArticulationSupport(result);

  assert.equal(contact.velocityImpulse, 1.25);
  assert.equal(contact.tangentImpulse, 5.5);
});

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const SPHERE: IAutoMoviePhysicalShapeSphere = {
  kind: "sphere",
  id: "contactSphere",
  material: "solid",
  radius: 0.25,
  transform: { position: ORIGIN, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

function contactPoint(): AutoMovieEngineXpbdWorld.IContact {
  const a: AutoMovieEngineXpbdCollider = collider(0, true);
  const b: AutoMovieEngineXpbdCollider = collider(1, false);
  return {
    a,
    b,
    pair: 0,
    normal: { x: 0, y: 1, z: 0 },
    localA: ORIGIN,
    localB: ORIGIN,
    friction: 1,
    restitution: 0,
    normalLambda: 0,
    tangentLambda: { ...ORIGIN },
    tangentImpulse: 0.5,
    frictionImpulse: { ...ORIGIN },
    twistRadius: 0,
    twistLambda: 0,
    twistImpulse: 0,
    approach: 0,
    separation: 0,
    detected: 0,
    velocityImpulse: 0.25,
  };
}

/** A sphere collider on its own body, both with the given handle. */
function collider(handle: number, dynamic: boolean): AutoMovieEngineXpbdCollider {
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
    position: ORIGIN,
    rotation: SPHERE.transform.rotation,
  });
  world.resume(handle);
  return world.createCollider(body, SPHERE, 1, 0, false);
}
