import assert from "node:assert/strict";

import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanEye,
} from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { betweenHumanPoints } from "./betweenHumanPoints";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanLids } from "./drawHumanLids";
import { layHumanFace } from "./layHumanFace";
import { openHumanLids } from "./openHumanLids";

test("the sampled lid margins wind once around the pupil through both corners", (): void => {
  const eye: IAutoMovieHumanEye = {
    palpebralFissureLength: 31,
    palpebralFissureHeight: 11,
    canthalTilt: 6,
  };
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const opening: IHumanLidOpening = openHumanLids(
    [32.5, 0, 0],
    "female",
    { face: { intercanthalWidth: 34, eyePair: { left: eye, right: eye } } },
    "left",
    notes,
  );
  assert.deepEqual(notes, []);
  const ring = drawHumanLids(
    { front: () => 12, steep: () => 1 },
    opening,
    undefined, notes,
  );
  assert.deepEqual(notes, []);
  assert.equal(ring.lidJoin?.length, ring.rows.length);
  for (const [i, { inner, outer }] of ring.lidJoin!.entries()) {
    const row = ring.rows[i]!;
    assert.ok(5 < inner && inner < outer && outer <= 13);
    for (const [column, distance] of [[inner, opening.under], [outer, opening.lap]] as const) {
      const k = Math.floor(column);
      const [x, y] = betweenHumanPoints(row[k]!, row[k + 1]!, column - k);
      const at = opening.beside(x - opening.eye[0], y - opening.eye[1]);
      // Root tolerance is one millionth of a millimetre along the ray.
      assert.ok(Math.abs(at - distance) < 1e-6, JSON.stringify({ i, column, at, distance }));
    }
  }

  // Each corner lies halfway between stations. Sample the cubic on both
  // sides of each corner, including the span from the last row to the first.
  const turns: readonly number[] = [0, HUMAN_LID_RING.front];
  const count: number = 4 * ring.rows.length;
  const charts: number[] = [];
  for (const turn of turns)
    for (let i: number = 0; i < count; ++i) charts.push(i / 4, turn);
  const points: Float64Array = AutoMovieGeometryLoftAssembly.sample(ring, new Float64Array(charts));

  // On this open eye each projected margin turns clockwise about the
  // pupil. A single downward crossing of its horizontal rules out extra laps.
  for (const [edge, turn] of turns.entries()) {
    let crossings: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const a: number = 3 * (edge * count + i);
      const b: number = 3 * (edge * count + (i + 1) % count);
      const x: number = points[a]! - opening.eye[0];
      const y: number = points[a + 1]! - opening.eye[1];
      const nextX: number = points[b]! - opening.eye[0];
      const nextY: number = points[b + 1]! - opening.eye[1];
      assert.ok(x * nextY - y * nextX < 0, `turn ${turn} at station ${i / 4}`);
      if (y > 0 && nextY <= 0) ++crossings;
    }
    assert.equal(crossings, 1, `turn ${turn}`);
  }
});

test("both measured lids approach the plain section through decreasing positive depths", () => {
  const eye: AutoMovieVector3Tuple = [31, 1600, 80];
  const head = { front: () => 92, steep: () => 1 };
  for (const height of [11, undefined]) {
    const section = (depth: number, side: "left" | "right") => {
      const own = {
        palpebralFissureLength: 30, palpebralFissureHeight: 11,
        creaseDepth: depth, ...(height === undefined ? {} : { creaseHeight: height }),
      };
      const face = { intercanthalWidth: 32, eyePair: { left: own, right: own } };
      const lid = openHumanLids(eye, "female", { face }, side);
      return { width: lid.breadth(0, 1), rows: drawHumanLids(head, lid).rows };
    };
    const plain = section(0, "left");
    let prior = Infinity;
    for (const depth of [1.5, 0.015, 0.001, 1e-4, 1e-5, 1e-6, 0]) {
      const drawn = section(depth, "right");
      // The right eye uses the reflected frame of the left eye.
      assert.deepEqual(drawn, section(depth, "left"));
      let peak = Math.abs(drawn.width - plain.width);
      for (const [i, row] of drawn.rows.entries())
        for (const [j, [x, y, z]] of row.entries()) {
          const [a, b, c] = plain.rows[i]![j]!;
          peak = Math.max(peak, Math.hypot(x - a, y - b, z - c));
        }
      if (depth === 1.5) assert.ok(peak > 0);
      if (depth <= 0.001) assert.ok(peak <= prior, JSON.stringify({ height, depth, prior, peak }));
      if (depth === 1e-6) assert.ok(peak < 1e-3);
      if (depth === 0) assert.equal(peak, 0);
      prior = peak;
    }
  }
});

function adultFace(name: "averageWoman" | "averageMan") {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const joints = humanCanonicalJointsOf(params);
  const { head, lids, mouth } = layHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
  const lid = lids[0];
  const sketch = drawHumanLids(head, lid);
  return {
    head, lid, mouth, sketch, ring: AutoMovieGeometryLoftAssembly.prepareDistance(sketch),
    cheek: AutoMovieGeometryLoftAssembly.prepareDistance(drawHumanHead(head, lids, mouth)),
  };
}

/** All checks read the same unmodified lid stations and recessed head. */
const faces: Partial<Record<"averageWoman" | "averageMan", ReturnType<typeof adultFace>>> = {};

test.each(["averageWoman", "averageMan"] as const)("the medial lid of %s has no trench between the tear lake and the cheek", (name) => {
  const { sketch } = faces[name] ??= adultFace(name);
  const half = sketch.rows.length / 2;
  // Check both banks of the tear lake. The margin must not turn back
  // into a valley deeper than both its rear edge and the adjacent skin.
  const hollow = [];
  for (let i = half - 3; i < half + 3; ++i) {
    const row = sketch.rows[i]!;
    const floor = Math.min(row[0]![2], row[3]![2]);
    const depth = floor - Math.min(row[1]![2], row[2]![2]);
    if (depth > 0) hollow.push({ i, depth });
  }
  assert.deepEqual(hollow, []);
});

test.each(["averageWoman", "averageMan"] as const)("both lid edges leave the pupil of %s in view through a turn", (name) => {
  const { lid, sketch } = faces[name] ??= adultFace(name);
  const [x, y, z] = lid.eye;
  const apex = z + lid.shell(lid.radius, 0, 0);
  // Opposite signs cover the reflected eye at the same head turn. Project
  // both boundaries about the corneal apex along the viewing direction.
  const count = sketch.rows.length * 4;
  for (const edge of [0, HUMAN_LID_RING.front]) {
    const charts = new Float64Array(2 * count);
    for (let i = 0; i < count; ++i) {
      charts[2 * i] = i / 4;
      charts[2 * i + 1] = edge;
    }
    const rim = AutoMovieGeometryLoftAssembly.sample(sketch, charts);
    for (const yaw of [-20, -10, 0, 10, 20]) {
      const angle = yaw * Math.PI / 180;
      const c = AutoMovieGeometryMath.cos(angle);
      const s = AutoMovieGeometryMath.sin(angle);
      const left = (i: number) => c * (rim[i]! - x) + s * (rim[i + 2]! - apex);
      let winding = 0;
      for (let i = 0; i < rim.length; i += 3) {
        const j = (i + 3) % rim.length;
        const a = rim[i + 1]! - y;
        const b = rim[j + 1]! - y;
        if ((a > 0) === (b > 0)) continue;
        const crossing = (b * left(i) - a * left(j)) / (b - a);
        if (crossing > 0) winding += a > 0 ? -1 : 1;
      }
      assert.equal(winding, -1, `turn ${yaw}, edge ${edge}`);
    }
  }
});

test.each(["averageWoman", "averageMan"] as const)("a vanishing crease leaves the lid and recessed head of %s continuous", (name) => {
  const { head, lid, mouth } = faces[name] ??= adultFace(name);
  const faults = [];
  for (const [creaseHeight, canthalTilt] of [[11, 0], [15, -8], [3.2, 11]] as const) {
    const measured = (creaseDepth: number) => {
      const own = { palpebralFissureLength: 30, palpebralFissureHeight: 11, creaseDepth, creaseHeight, canthalTilt };
      const face = { intercanthalWidth: 2 * (lid.eye[0] - 15), eyePair: { left: own, right: own } };
      return openHumanLids(lid.eye, name === "averageWoman" ? "female" : "male", { face });
    };
    const absent = measured(0);
    const faint = measured(1e-6);
    const change = (a: AutoMovieGeometryLoftAssembly.ISketch, b: AutoMovieGeometryLoftAssembly.ISketch): number => {
      assert.equal(a.rows.length, b.rows.length);
      let peak = 0;
      for (const [i, row] of a.rows.entries()) {
        assert.equal(row.length, b.rows[i]!.length);
        for (const [j, [x, y, z]] of row.entries()) {
          const [u, v, w] = b.rows[i]![j]!;
          peak = Math.max(peak, Math.hypot(x - u, y - v, z - w));
        }
      }
      return peak;
    };
    const breadth = Math.abs(absent.breadth(0, 1) - faint.breadth(0, 1));
    const ring = change(drawHumanLids(head, absent), drawHumanLids(head, faint));
    const carrier = change(drawHumanHead(head, [absent], mouth), drawHumanHead(head, [faint], mouth));
    // A millionth of a millimetre must not move even one knot by a micron.
    if (!(Math.max(breadth, ring, carrier) < 1e-3))
      faults.push({ creaseHeight, canthalTilt, breadth, ring, carrier });
  }
  assert.deepEqual(faults, []);
});

test.each(["averageWoman", "averageMan"] as const)("the pocket floor of %s cannot lift the head through the shared eyelid strip", (name) => {
  const { head, lid, sketch, mouth, cheek } = faces[name] ??= adultFace(name);
  // Keep the shallow lap and remove only the deeper descent towards
  // the eyeball. Raising its floor above the whole face makes that
  // displacement zero at every station without moving the edge.
  let calls = 0;
  const high: IHumanLidOpening = {
    ...lid, shell: (_, left, up) => {
      ++calls;
      assert.ok(lid.beside(left, up) < lid.under);
      return Infinity;
    },
  };
  const shallow = AutoMovieGeometryLoftAssembly.prepareDistance(drawHumanHead(head, [high], mouth));
  assert.ok(calls > 0);
  let checked = 0;
  let inside = 0;
  const faults = [];
  for (const [row, ring] of sketch.rows.entries()) {
    for (let i = 3; i < 14; ++i) {
      const point = ring[i]!;
      const way = lid.beside(point[0] - lid.eye[0], point[1] - lid.eye[1]);
      if (way > lid.lap) continue;
      const full = -cheek(point);
      // The upper crease needs the full recession inside the strip.
      if (way < lid.under) {
        ++inside;
        if (!(full <= 0.028)) faults.push({ row, i, point, way, full });
        continue;
      }
      ++checked;
      const lap = -shallow(point);
      // At these exact places the analytic floor term is zero.
      // A deep neighbouring knot can still swing the loft outwards.
      if (!(Math.max(lap, full) <= 0.028))
        faults.push({ row, i, point, way, lap, full, lift: full - lap });
    }
  }
  assert.ok(checked > 0 && inside > 0);
  assert.deepEqual(faults, []);
});

test.each(["averageWoman", "averageMan"] as const)("the lid and cheek of %s cover the skin under the inner corner without the nose", (name) => {
  const { head, lid, sketch, cheek, ring } = faces[name] ??= adultFace(name);
  const [left, up, forward] = lid.margin(0, "lower");
  // Use the inner end of the same rays as the joined nose check. Neither
  // the bridge nor blend growth should have to fill a hole in the lid.
  const missing = [];
  for (const aside of [-4, -2, 0, 2]) for (let below = 3; below <= 18; ++below) {
    const x = lid.eye[0] + left + aside;
    const y = lid.eye[1] + up - below;
    const z = head.front(x, y);
    const point: AutoMovieVector3Tuple = [x, y, z - 3];
    const cover = [ring(point), cheek(point)];
    if (Math.min(...cover) < 0) continue;
    const way = lid.beside(x - lid.eye[0], y - lid.eye[1]);
    const section = sketch.rows.slice(0, sketch.rows.length / 2).flatMap((row) => row.slice(2, 14))
      .map(([a, b, c]) => ({ away: (x - a) ** 2 + (y - b) ** 2, at: [a, b, c], depth: head.front(a, b) - c }))
      .sort((a, b) => a.away - b.away).slice(0, 3);
    missing.push({ aside, below, point, cover, way, corner: lid.eye[2] + forward, section });
  }
  assert.deepEqual(missing, []);
});

test.each(["averageWoman", "averageMan"] as const)("the medial crease of %s remains exposed between the margin and brow", (name) => {
  const { head, lid, sketch: drawn, cheek: skull } = faces[name] ??= adultFace(name);
  // Retain the actual crease stations for the control, as in openHumanLids.
  // Changing the height or starting with a dormant crease moves the samples.
  const plain = drawHumanLids(head, { ...lid, crease: { ...lid.crease, depth: 1e-6 } });
  const folds = [];
  for (let i = drawn.rows.length / 2; i < 3 * drawn.rows.length / 4; ++i) {
    const row = drawn.rows[i]!;
    // First point on the wall, crease, and its following wall.
    for (const j of [4, 5, 6]) {
      const point = row[j]!;
      const control = plain.rows[i]![j]!;
      assert.equal(point[0], control[0]);
      assert.equal(point[1], control[1]);
      const way = lid.beside(point[0] - lid.eye[0], point[1] - lid.eye[1]);
      if (way >= lid.under) continue;
      folds.push({ i, j, way, point, relief: control[2] - point[2], plain: skull(control), drawn: skull(point) });
    }
  }
  assert.ok(folds.some(({ relief }) => relief > lid.crease.depth / 2));
  // Both the bare wall and its crease must clear the cheek within
  // one tenth of the finest lid cell, as in the joined skin.
  assert.deepEqual(folds.filter(({ plain, drawn }) => Math.min(plain, drawn) < -0.028), []);
});

test.each(["averageWoman", "averageMan"] as const)("the lid of %s meets the bare cheek without alternating dents", (name) => {
  const { head, lid, cheek, ring } = faces[name] ??= adultFace(name);
  const [inner, high] = lid.margin(0, "lower");
  // Remove all rounding and every other part from the joined nose test.
  // The closer of the two raw skins is the visible one. Both skins
  // should already coincide where they exchange places.
  const dents = [];
  for (const aside of [-4, -2, 0, 2]) {
    const x = lid.eye[0] + inner + aside;
    const line = Array.from({ length: 16 }, (_, i) => {
      const y = lid.eye[1] + high - 3 - i;
      const front = head.front(x, y);
      const at = (z: number) => Math.min(ring([x, y, z]), cheek([x, y, z]));
      const z = AutoMovieGeometryMath.bracketedRoot(at, front - 3, front + 17, 0.003);
      const point: AutoMovieVector3Tuple = [x, y, z];
      return { z, front, lid: ring(point), cheek: cheek(point), way: lid.beside(x - lid.eye[0], y - lid.eye[1]) };
    });
    // As in the joined face, reject changes of sag over 0.06 mm
    // between adjacent 1 mm segments. A steady slope or arc cancels.
    const sag = line.slice(1, -1).map(({ z }, i) => (line[i]!.z + line[i + 2]!.z) / 2 - z);
    for (let i = 1; i < sag.length - 1; ++i) {
      const wave = sag[i]! - (sag[i - 1]! + sag[i + 1]!) / 2;
      if (Math.abs(wave) < 0.06) continue;
      dents.push({ aside, below: i + 4, wave, at: line.slice(i, i + 3) });
    }
  }
  assert.deepEqual(dents, []);
});
