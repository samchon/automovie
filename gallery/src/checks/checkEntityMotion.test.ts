import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SCENE_FPS } from "../scenes/SCENE_FPS";
import { checkEntityMotion } from "./checkEntityMotion";

const still = { x: 0, y: 0, z: 0, w: 1 } as const;
const at = (x: number, rotation: object = still): unknown =>
  [{ bone: "root", position: { x, y: 0, z: 0 }, rotation }];

describe("checkEntityMotion.search", () => {
  test("a jump between two frames is found at its second, small beside the motion around it", () => {
    const { moved, jumps } = checkEntityMotion.search((seconds) => at(3 * seconds + (seconds < 0.51 ? 0 : 0.004)), 1);
    assert.equal(moved, true);
    assert.deepEqual(jumps.map(({ name }) => name), ["[root].position"]);
    const { seconds, step } = jumps[0]!;
    assert.ok(Math.abs(seconds - 0.51) < 1e-3, String(seconds));
    // The last of ten halvings of a stored interval holds the jump and the motion at 3 m/s beside it.
    const beside: number = 3 / SCENE_FPS / 2 ** 10;
    assert.ok(Math.abs(step - (0.004 + beside)) < 1e-9, String(step));
  });

  test("a start from rest at full speed and a beat faster than the frames are no jumps", () => {
    for (const x of [
      (seconds: number) => Math.max(0, seconds - 0.51) * 20,
      (seconds: number) => 0.01 * Math.sin(2 * Math.PI * 200 * seconds),
    ])
      assert.deepEqual(checkEntityMotion.search((seconds) => at(x(seconds)), 1), { moved: true, kept: true, jumps: [] });
  });

  test("a way that storage rounds away need not be stored, and a turn that it keeps must be", () => {
    const creep = checkEntityMotion.search((seconds) => at(0.001 * seconds), 1);
    assert.deepEqual(creep, { moved: true, kept: false, jumps: [] });
    const turn = checkEntityMotion.search((seconds) =>
      at(0, { x: 0, y: Math.sin(0.01 * seconds), z: 0, w: Math.cos(0.01 * seconds) }), 1);
    assert.deepEqual(turn, { moved: true, kept: true, jumps: [] });
  });

  test("the other sign of a rotation is the same rotation, and a turn at once is a jump", () => {
    const flipped = checkEntityMotion.search((seconds) => at(0, seconds < 0.51 ? still : { x: 0, y: 0, z: 0, w: -1 }), 1);
    assert.deepEqual(flipped, { moved: false, kept: false, jumps: [] });
    const turned = checkEntityMotion.search((seconds) => at(0, seconds < 0.51 ? still : { x: 0, y: 1, z: 0, w: 0 }), 1);
    assert.deepEqual(turned.jumps.map(({ name }) => name), ["[root].rotation"]);
  });

  test("a droplet that is born beside others does not make them jump", () => {
    const drop = (index: number, seconds: number) => ({ spray: "bow", index, position: { x: index, y: seconds, z: 0 } });
    const report = checkEntityMotion.search((seconds) => ({
      particles: seconds < 0.51 ? [drop(1, seconds)] : [drop(2, seconds), drop(1, seconds)],
    }), 1);
    assert.deepEqual(report, { moved: true, kept: true, jumps: [] });
  });

  test("a surface whose one point jumps is found", () => {
    const report = checkEntityMotion.search((seconds) => ({
      surfaces: [{ mesh: { positions: [0, 0, 0, 1, seconds < 0.51 ? 0 : 0.2, 0], normals: [0, seconds < 0.3 ? 1 : -1, 0] } }],
    }), 1);
    assert.deepEqual(report.jumps.map(({ name }) => name), [".surfaces[0].mesh.positions"]);
  });
});
