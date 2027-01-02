import assert from "node:assert/strict";
import { test } from "vitest";

import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { standCurve } from "../internal/curve-writing/standCurve";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawWheel } from "../internal/test/drawWheel";
import { playStated } from "../internal/test/playStated";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStagedSampling } from "./AutoMovieKinematicsStagedSampling";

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
  const search = AutoMovieKinematicsStagedSampling.prepareNearestSolid(rig);
  const empty = AutoMovieKinematicsStagedSampling.prepareNearestSolid(motion.bodies[1]!.rig);
  const side = { type: "fixed", body: 0, link: 1, site: -1, transform: TRIAL_ORIGIN } as const;
  assert.ok(AutoMovieKinematicsStagedSampling.isBodyStillOn(motion, body, 0, 2));
  for (let i = 0; i < count; ++i) {
    const sample = reader.read({ second: (i * 7 % count) / count, rates: true });
    const state = sample.bodies[0]!;
    assert.ok(state.type === "present");
    const point = { x: 1 + i, y: 0, z: 0 };
    assert.equal(empty(state, point), null);
    const hit = search(state, point);
    assert.equal(hit?.link, 1);
    assert.ok(Math.abs(hit!.distance - (point.x - 0.25)) < 1e-9);
    assert.deepEqual(AutoMovieKinematicsStagedSampling.sidePlace(motion, sample, side), AutoMovieKinematicsStagedSampling.linkFrame(state, 1).position);
    assert.deepEqual(AutoMovieKinematicsStagedSampling.sideVelocity(motion, sample, side, point), AutoMovieKinematicsStagedSampling.pointVelocity(state, 1, point));
    let visits = 0;
    assert.equal(AutoMovieKinematicsStagedSampling.bodySpeed({ ...rig, get rig() { ++visits; return rig.rig; } }, { ...state, velocities: null }), null);
    assert.equal(visits, 0);
  }
});

test("nearest loose point keeps the first tie and scales distances outside the square range", () => {
  const points = Float32Array.of(-1, 0, 0, 1, 0, 0);
  assert.deepEqual(AutoMovieKinematicsStagedSampling.nearestLoosePoint(points, TRIAL_ORIGIN.position), { index: 0, distance: 1 });
  const rounded = Float32Array.of(1, 2 ** -26, 0, 1, 0, 0);
  assert.deepEqual(AutoMovieKinematicsStagedSampling.nearestLoosePoint(rounded, TRIAL_ORIGIN.position), { index: 0, distance: 1 });
  for (const x of [1e-200, 1e200])
    assert.deepEqual(AutoMovieKinematicsStagedSampling.nearestLoosePoint(new Float32Array(3), { x, y: 0, z: 0 }), { index: 0, distance: x });
});

test("bodySpeed reuses linksById, sideVelocity skips loose scan without speeds, and repeating curves narrow within one pass", () => {
  const { motion } = playStated({
    end: 2, statements: [], bodies: [{ id: "wheel", rig: drawWheel({ kind: "sphere", radius: 0.25 }) }],
  });
  const body = motion.bodies[0]!;
  const { rig } = body;
  const sample = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion })).read({ second: 0.5, rates: true });
  const state = sample.bodies[0]!;
  assert.ok(state.type === "present");

  // bodySpeed computes pure kinematic link speed without mass-weighted rig.rig reads.
  const linksById = new Map(rig.rig.links.map((link) => [link.id, link]));
  let rigReads = 0;
  const watchedRig = { ...rig, get rig() { ++rigReads; return rig.rig; } };
  const speedPrepared = AutoMovieKinematicsStagedSampling.bodySpeed(watchedRig, state, linksById);
  assert.equal(rigReads, 0);
  const speedFresh = AutoMovieKinematicsStagedSampling.bodySpeed(watchedRig, state);
  assert.equal(rigReads, 0);
  assert.equal(speedPrepared, speedFresh);

  // sideVelocity skips reading loose point buffers when looseSpeeds is null.
  let looseReads = 0;
  const looseSample = {
    bodies: [{
      ...state,
      looseSpeeds: null,
      get loose() { ++looseReads; return [Float32Array.of(0, 0, 0)]; },
    }],
  };
  const fakeMotion = {
    bodies: [{ ...body, rig: { ...rig, sites: [{ id: "hem", link: -1, loose: 0 }] } }],
  };
  assert.equal(
    AutoMovieKinematicsStagedSampling.sideVelocity(fakeMotion, looseSample, { type: "loose", body: 0, site: 0, transform: TRIAL_ORIGIN }, TRIAL_ORIGIN.position),
    null,
  );
  assert.equal(looseReads, 0);

  // isBodyStillOn narrows a multi-piece repeating curve inside one pass without reading later moving pieces.
  const place = {
    ...standCurve("place", [0, 0, 0], { start: 0, end: 2 }),
    times: Float64Array.of(0, 1, 2),
    coefficients: Float64Array.of(
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ),
    repeats: { count: 4, rise: Float64Array.of(0, 0, 0) },
  };
  const attitude = standCurve("attitude", [0, 0, 0, 1], { start: 0, end: 8 });
  const repeatingBody = {
    placements: [{ type: "free" as const, interval: { start: 0, end: 8 }, place: 0, attitude: 1 }],
    loose: [],
    coordinates: new Int32Array(),
  };
  assert.equal(AutoMovieKinematicsStagedSampling.isBodyStillOn({ curves: [place, attitude] }, repeatingBody, 2.1, 2.9), true);
  assert.equal(AutoMovieKinematicsStagedSampling.isBodyStillOn({ curves: [place, attitude] }, repeatingBody, 3.1, 3.9), false);
  assert.equal(AutoMovieKinematicsStagedSampling.isBodyStillOn({ curves: [place, attitude] }, repeatingBody, 2.0, 2.9), false);
  assert.equal(AutoMovieKinematicsStagedSampling.isBodyStillOn({ curves: [place, attitude] }, repeatingBody, 2.1, 2.9), true);
});
