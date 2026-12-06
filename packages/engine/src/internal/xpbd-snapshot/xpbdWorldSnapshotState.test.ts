import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdSnapshot } from "../../physics/AutoMovieEngineXpbdSnapshot";
import type { IXpbdWorldBinding } from "../xpbd-world/IXpbdWorldBinding";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { readXpbdWorldSnapshotState } from "./readXpbdWorldSnapshotState";
import { writeXpbdWorldSnapshotState } from "./writeXpbdWorldSnapshotState";

describe("writeXpbdWorldSnapshotState", () => {
  it("records the next free handle, field order and owned geometry", () => {
    const { world, runtime } = bind();
    const body: AutoMovieEngineXpbdBody = runtime.createBody(false, POSE);
    body.next = POSE;
    body.activeSet = { first: [[1, 3, 5, 1]], second: [[4, 8, 0, 0]] };
    world.resume(7);
    runtime.createCollider(body, SPHERE, 0.5, 0.2, true);
    const state: AutoMovieEngineXpbdSnapshot.IState =
      writeXpbdWorldSnapshotState(world);

    assert.deepEqual(Object.keys(state), [
      "format",
      "gravity",
      "settings",
      "bodies",
      "colliders",
      "joints",
      "contacts",
      "activeSets",
    ]);
    assert.equal(state.settings[3], 8);
    assert.deepEqual(state.colliders[0], {
      handle: 7,
      body: 0,
      shape: SPHERE,
      material: [0.5, 0.2, true],
    });
    assert.notEqual(state.colliders[0]!.shape, SPHERE);
    assert.deepEqual(state.bodies[0]!.next, POSE);
    assert.notEqual(state.bodies[0]!.next, POSE);
    assert.deepEqual(state.activeSets, [
      { body: 0, first: ["p3.5:-11"], second: ["b8"] },
    ]);
  });
});

describe("readXpbdWorldSnapshotState", () => {
  it("resolves versioned references by handle and restores ordered warm places", () => {
    const { world, runtime } = bind();
    readXpbdWorldSnapshotState(
      { ...contactState([1, 0], [0, 1]), format: 2 },
      world,
    );

    assert.deepEqual(
      world.colliders.map(({ handle }) => handle),
      [1, 0],
    );
    assert.equal(world.lastContacts()[0]!.a, world.colliders[1]);
    assert.equal(world.lastContacts()[0]!.b, world.colliders[0]);
    assert.deepEqual(world.bodies[0]!.activeSet, {
      first: [[0, 7, 3, 2], [1, 7, 3, 1], [2, 7, 3, 1]],
      second: [[3, 8, 2, 0], [4, 9, 0, 0]],
    });
    assert.equal(runtime.createBody(false, POSE).handle, 12);
  });

  it("accepts unambiguous index and handle references from pre-versioned state", () => {
    for (const references of [[0, 1], [3, 5]] as const) {
      const { world } = bind();
      readXpbdWorldSnapshotState(contactState([3, 5], references), world);
      assert.equal(world.lastContacts()[0]!.a, world.colliders[0]);
      assert.equal(world.lastContacts()[0]!.b, world.colliders[1]);
    }
  });

  it("refuses ambiguous pre-versioned and missing versioned collider references", () => {
    assert.throws(
      () =>
        readXpbdWorldSnapshotState(
          contactState([1, 0], [0, 1]),
          bind().world,
        ),
      { message: "Ambiguous legacy XPBD snapshot collider references" },
    );
    assert.throws(
      () =>
        readXpbdWorldSnapshotState(
          { ...contactState([3, 5], [0, 5]), format: 2 },
          bind().world,
        ),
      { message: "Unknown XPBD snapshot collider" },
    );
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const POSE: IAutoMovieRigidTransform = {
  position: ORIGIN,
  rotation: { ...ORIGIN, w: 1 },
};
const SPHERE: IAutoMoviePhysicalShapeSphere = {
  id: "sphere",
  kind: "sphere",
  material: "solid",
  radius: 0.5,
  transform: POSE,
};

/**
 * An empty world's binding joined to its runtime, with a world's defaults:
 * joints, contacts and handles go through the runtime, as a world's do.
 */
function bind(): { world: IXpbdWorldBinding; runtime: XpbdWorldRuntime } {
  const world: IXpbdWorldBinding = {
    gravity: ORIGIN,
    bodies: [],
    colliders: [],
    joints: [],
    timestep: 1 / 60,
    allowedError: 0.001,
    contactFrequency: 30,
    adoptJoint: (joint) => runtime.adoptJoint(joint),
    adoptContacts: (contacts) => runtime.adoptContacts(contacts),
    lastContacts: () => runtime.lastContacts(),
    resume: (next: number) => runtime.resume(next),
  };
  const runtime: XpbdWorldRuntime = new XpbdWorldRuntime(world, ORIGIN);
  return { world, runtime };
}

function contactState(
  handles: readonly [number, number],
  [a, b]: readonly [number, number],
): AutoMovieEngineXpbdSnapshot.IState {
  const bodyHandles: readonly [number, number] = [2, 4];
  const values: number[] = Array<number>(38).fill(0);
  values[6] = values[13] = values[30] = values[31] = 1;
  return {
    gravity: ORIGIN,
    settings: [1 / 120, 0.001, 30, 12],
    bodies: bodyHandles.map(
      (handle: number): AutoMovieEngineXpbdSnapshot.IBodyState => ({
        handle,
        dynamic: false,
        values: values.slice(),
        next: null,
      }),
    ),
    colliders: handles.map(
      (
        handle: number,
        index: number,
      ): AutoMovieEngineXpbdSnapshot.IColliderState => ({
        handle,
        body: bodyHandles[index]!,
        shape: SPHERE,
        material: [0.5, 0.2, false],
      }),
    ),
    joints: [],
    contacts: [
      {
        a,
        b,
        pair: 0,
        normal: { x: 1, y: 0, z: 0 },
        localA: ORIGIN,
        localB: ORIGIN,
        friction: 0.5,
        restitution: 0.2,
        normalLambda: 0,
        tangentLambda: ORIGIN,
        tangentImpulse: 0,
        frictionImpulse: ORIGIN,
        twistRadius: 0,
        twistLambda: 0,
        twistImpulse: 0,
        approach: 0,
        separation: 0,
        detected: 0,
        velocityImpulse: 0,
      },
    ],
    activeSets: [
      {
        body: 2,
        first: ["n7.3:2", "p7.3:-11", "t7.3:1", "p7.3:0"],
        second: ["c8:2-", "b9", "unknown"],
      },
    ],
  };
}
