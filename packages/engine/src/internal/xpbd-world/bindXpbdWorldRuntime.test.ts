import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import {
  bindXpbdWorldRuntime,
  bindXpbdWorldStep,
  createXpbdWorldBody,
  createXpbdWorldCollider,
  readXpbdWorldContacts,
  resumeXpbdWorldHandles,
  type IXpbdWorldBindings,
  type IXpbdWorldRuntime,
} from "./bindXpbdWorldRuntime";
import { readXpbdWorldArm } from "./readXpbdWorldArm";
import { restoreXpbdWorldSnapshotBytes } from "./xpbdWorldSnapshotBytes";

describe("bindXpbdWorldRuntime", () => {
  it("owns the captured gravity and continues handles after a restore", () => {
    const input: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const owner: IXpbdWorldBindings = bindings();
    const runtime: IXpbdWorldRuntime = bindXpbdWorldRuntime(owner, input);
    input.y = 8;
    assert.deepEqual(runtime.gravity, { x: 1, y: 2, z: 3 });

    const first: AutoMovieEngineXpbdBody = createXpbdWorldBody(
      runtime,
      true,
      POSE,
      0.5,
    );
    resumeXpbdWorldHandles(runtime, 7);
    const collider: AutoMovieEngineXpbdCollider = createXpbdWorldCollider(
      runtime,
      first,
      SPHERE,
      0,
      0,
      true,
    );
    const second: AutoMovieEngineXpbdBody = createXpbdWorldBody(
      runtime,
      false,
      POSE,
    );
    assert.equal(first.handle, 0);
    assert.equal(first.gravityScale, 0.5);
    assert.equal(collider.handle, 7);
    assert.equal(collider.body, first);
    assert.equal(second.handle, 8);
    assert.deepEqual(owner.bodies, [first, second]);
    assert.deepEqual(owner.colliders, [collider]);
  });

  it("calls prediction on an inactive world after setting the kinematic pose", () => {
    const owner: IXpbdWorldBindings = bindings();
    const runtime: IXpbdWorldRuntime = bindXpbdWorldRuntime(owner, ORIGIN);
    const body: AutoMovieEngineXpbdBody = createXpbdWorldBody(
      runtime,
      false,
      POSE,
    );
    const next: IAutoMovieVector3 = { x: 1, y: -2, z: 3 };
    body.next = { position: next, rotation: ROTATION };
    const step: ReturnType<typeof bindXpbdWorldStep> =
      bindXpbdWorldStep(runtime);
    let calls: number = 0;

    step(() => {
      calls++;
      assert.deepEqual(body.translation(), next);
    });

    assert.equal(calls, 1);
    assert.deepEqual(readXpbdWorldContacts(runtime), []);
  });
});

describe("readXpbdWorldArm", () => {
  it("rotates a local arm without shifting it by the body's centre", () => {
    const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
      0,
      true,
      { x: 9, y: 8, z: 7 },
      { x: 0, y: 0, z: 1, w: 0 },
    );
    assert.deepEqual(readXpbdWorldArm(body, { x: 2, y: 3, z: 4 }), {
      x: -2,
      y: -3,
      z: 4,
    });
  });
});

describe("restoreXpbdWorldSnapshotBytes", () => {
  it("preserves the restore refusal for an unsupported snapshot format", () => {
    const bytes: Uint8Array = new TextEncoder().encode(
      JSON.stringify({ format: 3, gravity: ORIGIN }),
    );
    assert.throws(
      () =>
        restoreXpbdWorldSnapshotBytes(
          bytes,
          (gravity: IAutoMovieVector3): AutoMovieEngineXpbdWorld =>
            new AutoMovieEngineXpbdWorld(gravity),
        ),
      { message: "Unsupported XPBD snapshot format" },
    );
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const POSE: IAutoMovieRigidTransform = { position: ORIGIN, rotation: ROTATION };
const SPHERE: IAutoMoviePhysicalShapeSphere = {
  id: "sphere",
  kind: "sphere",
  material: "solid",
  radius: 0.5,
  transform: POSE,
};

function bindings(): IXpbdWorldBindings {
  return {
    gravity: ORIGIN,
    bodies: [],
    colliders: [],
    joints: [],
    timestep: 1 / 60,
    allowedError: 0.001,
    contactFrequency: 30,
    adoptJoint: () => {
      throw new Error("Isolated world bindings do not add joints");
    },
  };
}
