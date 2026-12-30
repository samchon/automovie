import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";

test("a root can reverse relative to its bearer to meet a release velocity", () => {
  const body = { body: 0, values: new Float64Array(), rates: null };
  const angle = Math.PI / 72;
  const y = Math.sin(angle);
  const w = Math.cos(angle);
  const unknown = { body: 0, root: true, coordinates: new Int32Array(), tolerances: new Float64Array() };
  const request: AutoMovieKinematicsApproachLaying.IProps = {
    from: { bodies: [{ ...body, root: TRIAL_ORIGIN, velocity: null }] },
    start: 0, over: null, unknowns: [unknown], tolerance: { time: 0.001, distance: 0.001, angle: 0.1 },
    targets: [{
      second: 0.5, time: { begin: 0, peak: 0.5, share: null, stop: null },
      through: [], own: [], beside: [],
      pose: { bodies: [{
        ...body,
        root: { position: { x: 0.1, y: 0, z: 0 }, rotation: { x: 0, y, z: 0, w } },
        velocity: { linear: { x: 1, y: 0, z: 0 }, angular: { x: 0, y: 60, z: 0 } },
      }] },
    }],
  };
  const world = AutoMovieKinematicsApproachLaying.lay(request);
  assert.ok(!world.success);
  assert.deepEqual(world.errors.map(({ kind }) => kind), ["missed", "missed"]);
  const carried = AutoMovieKinematicsApproachLaying.lay({
    ...request, unknowns: [{ ...unknown, in: "bearer" }],
  });
  assert.ok(carried.success);
  const { place, attitude } = carried.value.pieces[0]!;
  assert.ok(Math.abs(evaluateStagedCurve(place, 0.5, 0)[0]! - 0.1) < 1e-12);
  assert.ok(Math.abs(evaluateStagedCurve(place, 0.5, 1)[0]! - 1) < 1e-12);
  const rotation = evaluateStagedCurve(attitude, 0.5, 0);
  const rate = evaluateStagedCurve(attitude, 0.5, 1);
  assert.ok(Math.abs(rotation[1]! - y) < 1e-12 && Math.abs(rotation[3]! - w) < 1e-12);
  assert.ok(Math.abs(2 * (w * rate[1]! - y * rate[3]!) - Math.PI / 3) < 1e-12);
});
