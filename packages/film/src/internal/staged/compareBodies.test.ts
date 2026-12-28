import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compareBodies } from "./compareBodies";

test("a limb that jumps over a cut is found although the root stays", (): void => {
  const before: Parameters<typeof compareBodies>[0] =
    { values: Float64Array.of(0, 4), frames: Float64Array.of(0, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1) };
  const after: Parameters<typeof compareBodies>[0] = { values: Float64Array.of(30, 3.5),
    frames: Float64Array.of(0, 1, 0, 0, 0, 0, 1, 1, 1, 0.2, Math.sin(Math.PI / 12), 0, 0, Math.cos(Math.PI / 12)) };
  const turned: ReturnType<typeof compareBodies> = compareBodies(before, after, "rotation");
  assert.equal(turned.number, 1);
  assert.ok(Math.abs(turned.change - Math.PI / 6) < 1e-7);
  assert.deepEqual(compareBodies(before, after, "translation"), { number: 1, change: 0.2 });
  assert.deepEqual(compareBodies(before, after, "translation", [0]), { number: 0, change: 0 });
  assert.deepEqual(compareBodies(before, after, "values", [1]), { number: 1, change: 0.5 });
  assert.deepEqual(compareBodies(before, after, "values"), { number: 0, change: 30 });
  assert.deepEqual(compareBodies({ values: new Float64Array(), frames: before.frames }, { values: new Float64Array(), frames: after.frames }, "values"),
    { number: -1, change: 0 });
});

test("selects the largest rotation and translation across 64 links matching direct angleAfterNormalize and distance", (): void => {
  const links: number = 64;
  const beforeFrames: Float64Array = new Float64Array(links * 7);
  const afterFrames: Float64Array = new Float64Array(links * 7);
  for (let i: number = 0; i < links; ++i) {
    const base: number = i * 7;
    beforeFrames[base] = i;
    beforeFrames[base + 6] = 1;
    afterFrames[base] = i + (i === 41 ? 2.5 : i * 0.01);
    const halfAngle: number = i === 37 ? Math.PI / 3 : (i * 0.01) / 2;
    afterFrames[base + 3] = Math.sin(halfAngle);
    afterFrames[base + 6] = Math.cos(halfAngle);
  }
  // Include a zero-norm quaternion link (normalizes to identity) at link 5.
  beforeFrames[5 * 7 + 6] = 0;
  const before = { values: new Float64Array(), frames: beforeFrames };
  const after = { values: new Float64Array(), frames: afterFrames };

  const rot = compareBodies(before, after, "rotation");
  assert.equal(rot.number, 37);
  assert.ok(
    Object.is(
      rot.change,
      AutoMovieGeometryQuaternion.angleAfterNormalize(
        { x: 0, y: 0, z: 0, w: 1 },
        { x: Math.sin(Math.PI / 3), y: 0, z: 0, w: Math.cos(Math.PI / 3) },
      ),
    ),
  );
  const tr = compareBodies(before, after, "translation");
  assert.equal(tr.number, 41);
  assert.ok(
    Object.is(
      tr.change,
      AutoMovieGeometryVector3.distance({ x: 41, y: 0, z: 0 }, { x: 43.5, y: 0, z: 0 }),
    ),
  );

  // Positive control: a larger rotation at link 60 takes over as the winner.
  afterFrames[60 * 7 + 3] = Math.sin(Math.PI * 0.45);
  afterFrames[60 * 7 + 6] = Math.cos(Math.PI * 0.45);
  const updated = compareBodies(before, after, "rotation");
  assert.equal(updated.number, 60);
  assert.ok(updated.change > rot.change);
});
