import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import type { IXpbdWorldBinding } from "./IXpbdWorldBinding";
import { XpbdWorldRuntime } from "./XpbdWorldRuntime";
import { restoreXpbdWorldSnapshotBytes } from "./restoreXpbdWorldSnapshotBytes";
import { writeXpbdWorldSnapshotBytes } from "./writeXpbdWorldSnapshotBytes";

/** An empty world's binding joined to its runtime, with a world's defaults. */
interface IBound {
  readonly world: IXpbdWorldBinding;
  readonly runtime: XpbdWorldRuntime;
}

function bind(gravity: IAutoMovieVector3): IBound {
  const world: IXpbdWorldBinding = {
    gravity: { ...gravity },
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
  const runtime: XpbdWorldRuntime = new XpbdWorldRuntime(world, gravity);
  return { world, runtime };
}

/** Every Float64 a body reads: pose, centre of mass, velocities and pending force and torque. */
function values(world: IXpbdWorldBinding): number[] {
  return world.bodies.flatMap((body: AutoMovieEngineXpbdBody): number[] =>
    [body.translation(), body.rotation(), body.worldCom(), body.linvel(), body.angvel(), body.userForce(), body.userTorque()].flatMap(
      (v: IAutoMovieVector3 & { w?: number }): number[] => (v.w === undefined ? [v.x, v.y, v.z] : [v.x, v.y, v.z, v.w]),
    ),
  );
}

describe("XPBD world snapshot bytes", () => {
  it("restores a world bit for bit, negative zero included, and steps it to the same bytes", () => {
    const { world, runtime } = bind({ x: 0, y: -9.81, z: 0 });
    world.timestep = 1 / 3840;
    const body = runtime.createBody(true, { position: { x: 0.1, y: 1, z: -0.2 }, rotation: prepareAxisAngle({ x: 0.6, y: 0, z: 0.8 })(30) }, 0.5);
    body.setMass(2, { x: 0.01, y: -0.02, z: 0.03 }, { x: 0.1, y: 0.2, z: 0.3 }, prepareAxisAngle({ x: 0, y: 1, z: 0 })(20));
    body.setLinvel({ x: 1, y: -0, z: -0.5 });
    body.setAngvel({ x: 3, y: 1, z: -2 });
    body.addForce({ x: 0.5, y: 0.25, z: 0 });
    body.addTorque({ x: 0, y: 0.1, z: -0.2 });

    const snapshot: Uint8Array = writeXpbdWorldSnapshotBytes(world);
    let created: IBound | undefined;
    const rebuilt: IXpbdWorldBinding = restoreXpbdWorldSnapshotBytes(
      snapshot,
      (gravity: IAutoMovieVector3): IXpbdWorldBinding => (created = bind(gravity)).world,
    );
    const restored: IBound = created!;
    assert.equal(rebuilt, restored.world);
    assert.deepEqual(writeXpbdWorldSnapshotBytes(restored.world), snapshot);
    const original: number[] = values(world);
    const copy: number[] = values(restored.world);
    assert.equal(copy.length, original.length);
    assert.ok(original.every((value, i) => Object.is(value, copy[i])));
    assert.ok(Object.is(restored.world.bodies[0]!.linvel().y, -0));
    runtime.prepareStep()();
    restored.runtime.prepareStep()();
    assert.deepEqual(writeXpbdWorldSnapshotBytes(restored.world), writeXpbdWorldSnapshotBytes(world));
  });

  it("refuses an unsupported snapshot format after creating the world and before reading into it", () => {
    const gravity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const bytes: Uint8Array = new TextEncoder().encode(JSON.stringify({ format: 3, gravity }));
    const created: IBound[] = [];
    assert.throws(
      () =>
        restoreXpbdWorldSnapshotBytes(bytes, (g: IAutoMovieVector3): IXpbdWorldBinding => {
          const bound: IBound = bind(g);
          created.push(bound);
          return bound.world;
        }),
      { message: "Unsupported XPBD snapshot format" },
    );
    assert.deepEqual(created.map(({ world }) => world.gravity), [gravity]);
    assert.deepEqual(created.map(({ world }) => [world.bodies.length, world.timestep]), [[0, 1 / 60]]);
  });
});
