import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";

/** Every Float64 a body reads: pose, centre of mass, velocities and pending force and torque. */
function values(world: AutoMovieEngineXpbdWorld): number[] {
  return world.bodies.flatMap((body: AutoMovieEngineXpbdBody): number[] =>
    [body.translation(), body.rotation(), body.worldCom(), body.linvel(), body.angvel(), body.userForce(), body.userTorque()].flatMap(
      (v: IAutoMovieVector3 & { w?: number }): number[] => (v.w === undefined ? [v.x, v.y, v.z] : [v.x, v.y, v.z, v.w]),
    ),
  );
}

describe("XPBD world snapshot bytes", () => {
  it("restores a world bit for bit, negative zero included, and steps it to the same bytes", () => {
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: -9.81, z: 0 });
    world.timestep = 1 / 3840;
    const body = world.createBody(true, { position: { x: 0.1, y: 1, z: -0.2 }, rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0.6, y: 0, z: 0.8 })(30) }, 0.5);
    body.setMass(2, { x: 0.01, y: -0.02, z: 0.03 }, { x: 0.1, y: 0.2, z: 0.3 }, AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(20));
    body.setLinvel({ x: 1, y: -0, z: -0.5 });
    body.setAngvel({ x: 3, y: 1, z: -2 });
    body.addForce({ x: 0.5, y: 0.25, z: 0 });
    body.addTorque({ x: 0, y: 0.1, z: -0.2 });

    const snapshot: Uint8Array = world.takeSnapshot();
    const restored = AutoMovieEngineXpbdWorld.restoreSnapshot(snapshot);
    assert.deepEqual(restored.takeSnapshot(), snapshot);
    const original: number[] = values(world);
    const copy: number[] = values(restored);
    assert.equal(copy.length, original.length);
    assert.ok(original.every((value, i) => Object.is(value, copy[i])));
    assert.ok(Object.is(restored.bodies[0]!.linvel().y, -0));
    world.prepareStep()();
    restored.prepareStep()();
    assert.deepEqual(restored.takeSnapshot(), world.takeSnapshot());
  });
});
