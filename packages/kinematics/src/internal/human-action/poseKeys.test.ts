import assert from "node:assert/strict";
import { test } from "vitest";

import { poseKeys } from "./poseKeys";

const zero = { x: 0, y: 0, z: 0 };
const root = { position: { ...zero, z: 7 }, rotation: { ...zero, y: 1, w: 0 } };
const instants = ["start", "arrive", "end"].map((name, filmSecond) => ({ name, filmSecond }));
const keys = instants.map(({ name, filmSecond }) => ({
  time: name,
  posture: { root: { ...zero, z: filmSecond }, yaw: 0, pitch: 0, roll: 0, limbs: {},
    joints: { head: [filmSecond, 0, 0] as const } },
  velocity: { ...zero, z: filmSecond === 1 ? 2 : 0 },
  after: zero,
}));

test("keyed motion retains one-sided tangents in the entered frame", () => {
  const track = poseKeys({ instants }, { frame: "entry", keys }, root, [], ["head"]);
  assert.ok(track);
  assert.equal(track.read(1, true).velocity?.z, -2);
  assert.equal(track.read(1, false).velocity?.z, 0);
  assert.equal(track.read(1, false).frame?.position.z, 6);
  assert.equal(track.read(4, false).frame?.position.z, 5);
  assert.equal(track.read(4, false).velocity?.z, 0);
  assert.equal(track.read(1, false).joints[0]?.flexion, 1);
  assert.ok(track.speed >= 2);
  assert.equal(poseKeys({ instants }, { keys: [...keys].reverse() }, root, [], ["head"]), null);
});

test("group turns change axis only at a stopped neutral key", () => {
  function admissible(angle: number, stop: boolean) {
    return poseKeys({ instants }, { keys: keys.map((key, i) => ({
      ...key, stop, posture: { ...key.posture, pitch: i === 0 ? angle : 0, roll: i === 2 ? 20 : 0 },
    })) }, root, [], ["head"])?.directTurn();
  }
  assert.equal(admissible(45, true), true);
  assert.equal(admissible(46, true), false);
  assert.equal(admissible(45, false), false);
});
