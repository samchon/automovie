import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerRequest, IAutoMovieMotionSpacingAvoiding as Spacing,
  IAutoMoviePerformanceReader as Reader, IAutoMovieVector3 as Point,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../../performance/preparePerformanceReader";
import type { Rigs } from "../../performance/retainedRigs";
import { solveMovement } from "../solveMovement";

function unexpected(): never {
  assert.fail("No external models are needed.");
}
const request: IAutoMovieCompilerRequest = {
  get model(): never { return unexpected(); },
  get motion(): never { return unexpected(); },
  get environment(): never { return unexpected(); },
  get staging(): never { return unexpected(); },
  with: unexpected, run: unexpected,
};
const rotation = { x: 0, y: 0, z: 0, w: 1 };
function point(x: number, z: number): Point {
  return { x, y: 0, z };
}
function plan(spacing: Spacing, starts: Point[]) {
  const ids = starts.map((_, i) => String(i));
  const rigs: Rigs = new Map(ids.map((id) => [id, { parents: new Map(), sites: new Map(),
    measures: new Map([["hipHeight", 0.9], ["shoulderHalfWidth", 0.18], ["upperArmRadius", 0.07]]) }]));
  const reader: Reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 20 }, ({ filmSecond }) => ({
    success: true, value: { filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
      performers: ids.map((id, i) => ({ id, root: { position: starts[i]!, rotation }, bones: null, placement: null,
        frames: [], polygon: null, motion: null, clinical: null, velocity: null, angularVelocity: null,
        surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null })) },
  }), undefined, undefined, undefined, rigs);
  return solveMovement(request, { root: "walk", path: [], iterations: [] },
    { type: "group", spacing }, () => reader).value;
}
const walk: Spacing = {
  type: "avoiding", members: [{ subject: "0", goals: [point(0, 10)] }],
  pace: { froude: 0.25, seed: "s" }, start: 0, end: 20,
};

test("the group avoids a moving course and preserves world offsets", () => {
  const result = plan({ ...walk, together: [["0", "1"]],
    members: [...walk.members, { subject: "1", goals: [point(-8, 0)] }],
    obstacles: [{ subject: "cart", bottom: 0, top: 2,
      footprint: [point(-1, -0.5), point(1, -0.5), point(1, 0.5), point(-1, 0.5)],
      motion: { type: "translation", frame: { position: point(-8, 5), rotation }, velocity: point(2, 0) } }],
  }, [point(0, 0), point(0.6, 0)]);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const [one, two] = result.value.bodies;
  for (let t = 0; t <= 20; t += 1 / 24) {
    const p = one!.pose(t).root.position;
    const q = two!.pose(t).root.position;
    assert.ok(nclose(q.x - p.x, 0.6, 1e-12) && nclose(q.z, p.z, 1e-12));
    for (const { x, z } of [p, q])
      assert.ok(Math.hypot(Math.max(0, Math.abs(x + 8 - 2 * t) - 1), Math.max(0, Math.abs(z - 5) - 0.5)) >= 0.25);
  }
  assert.ok(one!.pose(20).root.position.z > 9.75);
});

test("persistent overlap refuses the group at its opening knot", () => {
  const result = plan({ ...walk, members: [...walk.members, { subject: "1", goals: [point(0, 10)] }] },
    [point(0, 0), point(0, 0)]);
  assert.ok(!result.success && !result.value);
  assert.match(result.errors[0]!.reason, /overlap/);
});

test("a faster enclosing wall leaves a playable prefix before penetration", () => {
  const result = plan({ ...walk, end: 2, obstacles: [{ subject: "wall", bottom: 0, top: 2,
    footprint: [point(-10, -1), point(10, -1), point(10, 1), point(-10, 1)],
    motion: { type: "translation", frame: { position: point(0, -5), rotation }, velocity: point(0, 10) } }] },
  [point(0, 0)]);
  assert.ok(!result.success && result.value);
  const body = result.value.bodies[0]!;
  assert.ok(body.end > 0 && body.end < 1);
  assert.ok(body.pose(body.end).root.position.z >= -5 + 10 * body.end + 1.25);
  assert.ok(nclose(body.pose(2).root.position.z, body.pose(body.end).root.position.z, 1e-12));
});

test("subject-keyed pace and reaction survive reordering and seeks", () => {
  const members = [...walk.members, { subject: "1", goals: [point(30, 10)] }];
  const spacing: Spacing = { ...walk, members, latency: "reaction",
    pace: { ...walk.pace, spread: { mean: 1.34, deviation: 0.15, least: 0.5 } } };
  const starts = [point(0, 0), point(30, 0)];
  const left = plan(spacing, starts);
  const right = plan({ ...spacing, members: [...members].reverse() }, starts);
  assert.ok(left.success && right.success);
  const a = left.value.bodies[0]!;
  const b = right.value.bodies[1]!;
  assert.ok(a.pose(1).root.position.z > 0 && Math.abs(a.pose(0.05).root.position.z) < 1e-12);
  for (const t of [2, 0.3, 7, 1, 2])
    assert.ok(nclose(a.pose(t).root.position.z, b.pose(t).root.position.z, 1e-12));
});
