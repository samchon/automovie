import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { AutoMovieCoreXpbdCollider } from "../../physics/collision/AutoMovieCoreXpbdCollider";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { prepareCollectXpbdSupportRows } from "./prepareCollectXpbdSupportRows";

describe("prepareCollectXpbdSupportRows", () => {
  it("reads the tree side in tree coordinates and adds a loaded torsional row", () => {
    const floor: AutoMovieCoreXpbdCollider = collider(0, false, ORIGIN);
    const support: AutoMovieCoreXpbdCollider = collider(
      1,
      true,
      { x: 10, y: 0.5, z: 0 },
    );
    support.body.velocity = { x: 0, y: 0.25, z: 0 };
    const tree = {
      origin: { x: 10, y: 0, z: 0 },
      places: [undefined, 0],
      states: [{ body: support.body }],
    };
    const first: AutoMovieCoreXpbdWorld.IContact = point(floor, support, -0.25);
    const second: AutoMovieCoreXpbdWorld.IContact = point(floor, support, 0.25);
    const collect: ReturnType<typeof prepareCollectXpbdSupportRows> =
      prepareCollectXpbdSupportRows(0.5, true);
    const set: AutoMovieCoreXpbdArticulation.ISet = collect(tree, [[first, second]]);
    assert.equal(set.patches.length, 1);
    assert.deepEqual(set.patches[0]?.normals, [0, 1]);
    assert.deepEqual(set.patches[0]?.tangents, [2, 3]);
    assert.equal(set.patches[0]?.torsion, 4);
    assert.equal(set.patches[0]?.normal, 2);
    assert.deepEqual(
      set.rows.slice(0, 2).map(({ point, lower, velocity }) => [point, lower, velocity]),
      [
        [{ x: -0.25, y: 0, z: 0 }, -1, 0.25],
        [{ x: 0.25, y: 0, z: 0 }, -1, 0.25],
      ],
    );
    assert.deepEqual(set.rows[0]?.direction, UP);
    assert.equal(set.rows[4]?.moment, true);

    floor.body.dynamic = true;
    assert.deepEqual(collect(tree, [[first, second]]), { rows: [], patches: [] });
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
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
  dynamic: boolean,
  position: IAutoMovieVector3,
): AutoMovieCoreXpbdCollider {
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
  const body: AutoMovieCoreXpbdBody = world.createBody(dynamic, {
    position,
    rotation: ROTATION,
  });
  world.resume(handle);
  return world.createCollider(body, SPHERE, 0.5, 0, false);
}

function point(
  a: AutoMovieCoreXpbdCollider,
  b: AutoMovieCoreXpbdCollider,
  x: number,
): AutoMovieCoreXpbdWorld.IContact {
  return {
    a,
    b,
    pair: 0,
    normal: UP,
    localA: { x: 10 + x, y: 0, z: 0 },
    localB: { x, y: -0.5, z: 0 },
    friction: 0.5,
    restitution: 0,
    normalLambda: 0.5,
    tangentLambda: { ...ORIGIN },
    tangentImpulse: 0,
    frictionImpulse: { ...ORIGIN },
    twistRadius: 0,
    twistLambda: 0,
    twistImpulse: 0,
    approach: 0,
    separation: 0,
    detected: 0,
    velocityImpulse: 0,
  };
}
