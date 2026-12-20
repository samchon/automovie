import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type { IAutoMovieMotionPropLaunch, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { dispersion } from "./dispersion";
import { release } from "./release";

const launch: IAutoMovieMotionPropLaunch = {
  prop: "ball", time: 1, point: { x: 1, y: 2, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 },
  velocity: { x: 2, y: -2, z: 0 }, sphere: { centre: { x: 0.25, y: 0, z: 0 }, radius: 0.1 },
};
const event: Reader.IInteraction = {
  id: "throw", kind: "release", actor: "thrower", object: "ball", source: "scriptedCue", filmSecond: 1,
  occurrence: null, point: launch.point, velocity: launch.velocity, actionIndex: 0, target: null,
  reaction: null, normal: null, impulse: null, force: null, exit: null,
};

function stage(start: number = 0, interactions: Reader.IInteraction[] = [event]): Reader {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  return preparePerformanceReader({
    actions: [], cues: [], interactions, events: [], contacts: [], simulations: [],
    custody: [{ prop: "ball", carrier: "thrower", site: "gripRight", bone: "rightHand",
      interval: { start, end: 1 }, frame, moving: false }],
  }, { start: 0, end: 3 }, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [], shapes: [], effects: [], flights: [], inHand: [], groupContacts: [],
  } }), undefined, {
    declarations: [{ id: "ball", points: {}, frame }], sites: new Map(),
    releases: new Map([["throw", { launch, end: 1.5 }]]),
    carrier(id, _, instant) {
      assert.equal(id, "thrower");
      const t = instant.filmSecond;
      assert.equal(instant.side, t === 1 ? "left" : "right");
      return { position: { x: t * t, y: 2 * t, z: 0 }, rotation: launch.rotation! };
    },
  });
}

test("measure the incoming quadratic and include the rotated centre at the free leg endpoint", () => {
  const point = { x: 1.75, y: 3 - Gravity.STANDARD / 8, z: 0 };
  const incoming = { step: 0.125, until: 1.5, target: point };
  const result = release(stage(0.75), { interaction: "throw", crossing: point, incoming });
  assert.ok(result.success);
  assert.equal(result.value.elevation, -45);
  assert.equal(result.value.crossing, 0.5);
  assert.deepEqual(result.value.incoming?.velocity, { x: 2, y: 2, z: 0 });
  assert.ok(nclose(result.value.incoming!.miss, 0, 1e-14));
  for (const x of [0.75, 0, 2])
    assert.equal(release(stage(), { interaction: "throw", crossing: { ...point, x } }).success, false);
  for (const step of [0, Number.MIN_VALUE, 0.2])
    assert.equal(release(stage(0.75), { interaction: "throw", incoming: { ...incoming, step } }).success, false);
  assert.equal(release(stage(0, [event, event]), { interaction: "throw" }).success, false);
});

test("population dispersion preserves units, signed angles and independent coordinate scales", () => {
  assert.deepEqual(dispersion({ unit: "s", values: [1] }), { success: true, value: 0 });
  assert.deepEqual(dispersion({ unit: "deg", values: [-179, 179] }), { success: true, value: 179 });
  assert.deepEqual(dispersion({ unit: "m", values: [
    { x: 1e300, y: 0, z: 0 }, { x: 1e300, y: 6, z: 8 },
  ] }), { success: true, value: 5 });
  for (const x of [1e-300, 1e300])
    assert.deepEqual(dispersion({ unit: "s", values: [-x, x] }), { success: true, value: x });
  for (const values of [[], [Infinity], [NaN]]) assert.equal(dispersion({ unit: "s", values }).success, false);
});
