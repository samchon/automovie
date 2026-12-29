import assert from "node:assert/strict";
import { test } from "vitest";

import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawWheel } from "../internal/test/drawWheel";
import { playStated } from "../internal/test/playStated";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStagedSampling as Sampling } from "./AutoMovieKinematicsStagedSampling";

test.each([8, 16])("fixed samples keep one nearest-solid reader for %i irregular visits", (count) => {
  const { motion } = playStated({
    end: 2, statements: [], bodies: [
      { id: "wheel", rig: drawWheel({ kind: "sphere", radius: 0.25 }) },
      { id: "cloth", rig: CLOTHED_RIG },
    ],
  });
  const body = motion.bodies[0]!;
  const { rig } = body;
  const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
  const search = Sampling.prepareNearestSolid(rig);
  const empty = Sampling.prepareNearestSolid(motion.bodies[1]!.rig);
  const side = { type: "fixed", body: 0, link: 1, site: -1, transform: TRIAL_ORIGIN } as const;
  assert.ok(Sampling.isBodyStillOn(motion, body, 0, 2));
  for (let i = 0; i < count; ++i) {
    const sample = reader.read({ second: (i * 7 % count) / count, rates: true });
    const state = sample.bodies[0]!;
    assert.ok(state.type === "present");
    const point = { x: 1 + i, y: 0, z: 0 };
    assert.equal(empty(state, point), null);
    const hit = search(state, point);
    assert.equal(hit?.link, 1);
    assert.ok(Math.abs(hit!.distance - (point.x - 0.25)) < 1e-9);
    assert.deepEqual(Sampling.sidePlace(motion, sample, side), Sampling.linkFrame(state, 1).position);
    assert.deepEqual(Sampling.sideVelocity(motion, sample, side, point), Sampling.pointVelocity(state, 1, point));
    let visits = 0;
    assert.equal(Sampling.bodySpeed({ ...rig, get rig() { ++visits; return rig.rig; } }, { ...state, velocities: null }), null);
    assert.equal(visits, 0);
  }
});

test("nearest loose point keeps the first tie and scales distances outside the square range", () => {
  const points = Float32Array.of(-1, 0, 0, 1, 0, 0);
  assert.deepEqual(Sampling.nearestLoosePoint(points, TRIAL_ORIGIN.position), { index: 0, distance: 1 });
  const rounded = Float32Array.of(1, 2 ** -26, 0, 1, 0, 0);
  assert.deepEqual(Sampling.nearestLoosePoint(rounded, TRIAL_ORIGIN.position), { index: 0, distance: 1 });
  for (const x of [1e-200, 1e200])
    assert.deepEqual(Sampling.nearestLoosePoint(new Float32Array(3), { x, y: 0, z: 0 }), { index: 0, distance: x });
});
