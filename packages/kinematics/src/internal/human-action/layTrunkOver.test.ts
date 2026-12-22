import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layTrunkOver } from "./layTrunkOver";

const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const entry: Frame = { position: { x: 1, y: 0.9, z: -2 }, rotation: yaw(30) };

/** A support that walks along x while it turns, a third of a radian in a second. */
function support(second: number) {
  return {
    root: { position: { x: 1 + 0.7 * second, y: 0.9, z: -2 }, rotation: yaw(30 + second / 3 / Q.DEG2RAD) },
    velocity: { x: 0.7, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 1 / 3, z: 0 },
  };
}

/** A trunk that sinks, shifts and pitches about its own lateral axis. */
function trunk(second: number) {
  return {
    frame: { position: V.add(entry.position, { x: 0.1 * second, y: -0.2 * second, z: 0.05 * second }),
      rotation: Q.multiply(entry.rotation, pitch(20 * second)) },
    velocity: { x: 0.1, y: -0.2, z: 0.05 },
    angularVelocity: Q.rotateVector(entry.rotation, { x: 20 * Q.DEG2RAD, y: 0, z: 0 }),
  };
}

test("a trunk moves over its support by its own offset, and each alone is itself", () => {
  const at = support(0.6);
  assert.ok(vclose(layTrunkOver(at, entry, { frame: entry }).root.position, at.root.position, 1e-12));
  const still = { root: entry, velocity: V.scale(at.velocity, 0), angularVelocity: V.scale(at.velocity, 0) };
  const alone = layTrunkOver(still, entry, trunk(0.6));
  assert.ok(vclose(alone.root.position, trunk(0.6).frame.position, 1e-12));
  assert.ok(vclose(alone.velocity, trunk(0.6).velocity, 1e-12));
  assert.ok(Q.angle(alone.root.rotation, trunk(0.6).frame.rotation) < 1e-6);
  // A support that turned by half a circle carries a step ahead backwards.
  const turned = { ...still, root: { ...entry, rotation: Q.multiply(yaw(180), entry.rotation) } };
  assert.ok(vclose(layTrunkOver(turned, entry, { frame: { ...entry, position: V.add(entry.position, { x: 0, y: 0, z: 1 }) } }).root.position,
    V.add(entry.position, { x: 0, y: 0, z: -1 }), 1e-12));
});

test("the velocities of the sum are its own rates, and an unknown one stays unknown", () => {
  const h = 1e-5, t = 0.6;
  const [before, at, after] = [t - h, t, t + h].map((second) => layTrunkOver(support(second), entry, trunk(second)));
  assert.ok(vclose(at!.velocity, V.scale(V.subtract(after!.root.position, before!.root.position), 1 / (2 * h)), 1e-8));
  const change = Q.multiply(after!.root.rotation, Q.inverse(before!.root.rotation));
  assert.ok(vclose(at!.angularVelocity, V.scale({ x: change.x, y: change.y, z: change.z }, Math.sign(change.w) / h), 1e-8));
  assert.equal(layTrunkOver({ ...support(t), velocity: null }, entry, trunk(t)).velocity, null);
});
