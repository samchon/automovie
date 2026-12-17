import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAimedRollBand } from "./prepareAimedRollBand";

test("an oblique gaze cuts two distinct arcs from the wrist circle", () => {
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle(
    AutoMovieCoreVector3.normalize({ x: 1, y: 2, z: 3 }),
  );
  const pivot = { x: 0.03, y: 1.55, z: 0.26 };
  const shoulder = { x: 0.2, y: 1.4, z: 0.03 };
  const wrist = (angle: number): IAutoMovieVector3 => AutoMovieCoreVector3.add(
    pivot, AutoMovieCoreQuaternion.rotateVector(turn(angle), { x: 0.16, y: -0.06, z: 0 }),
  );
  const bands = prepareAimedRollBand(shoulder, wrist, 0.28, 0.38);
  assert.equal(bands.length, 2);
  for (const band of bands)
    for (const boundary of band) {
      const distance = AutoMovieCoreVector3.distance(shoulder, wrist(boundary));
      assert(Math.min(Math.abs(distance - 0.28), Math.abs(distance - 0.38)) < 1e-12);
    }
  for (let angle = -180; angle < 180; angle += 0.25) {
    const distance = AutoMovieCoreVector3.distance(shoulder, wrist(angle));
    const inside = bands.some(([a, b]) =>
      [angle - 360, angle, angle + 360].some((t) => a <= t && t <= b),
    );
    assert.equal(inside, distance >= 0.28 && distance <= 0.38);
  }
});

test("a wrist on the gaze axis stays fixed through a full turn", () => {
  const shoulder = { x: 0, y: 1, z: 0 };
  const wrist = () => ({ ...shoulder, z: 0.5 });
  assert.deepEqual(prepareAimedRollBand(shoulder, wrist, 0.1, 0.5), [[-180, 180]]);
  assert.deepEqual(prepareAimedRollBand(shoulder, wrist, 0.1, 0.49), []);
  assert.deepEqual(prepareAimedRollBand(shoulder, wrist, 0.51, 0.6), []);
});
