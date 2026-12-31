import assert from "node:assert/strict";

import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { seatHumanHead } from "../limb/seatHumanHead";
import { prepareHumanHeadMap } from "./prepareHumanHeadMap";
import { prepareHumanThroatSupports } from "./prepareHumanThroatSupports";

type Pair = Parameters<typeof prepareHumanHeadMap>[0][number];

test("a refused field identifies both contradictory supports and keeps independent points drawable", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const form: AutoMovieVector3Tuple = [0, 10, 40];
  const map = prepareHumanHeadMap([
    [form, [0, 10, 42], 1, "menton"],
    [form, [0, 10, 39], 2, "cervical"],
    [[0, 30, 40], [0, 30, 40], 3, "glabella"],
  ], ["menton", "cervical", "glabella"], notes);
  const independent: AutoMovieVector3Tuple = [50, 90, 70];
  for (const carry of [map.fit(), map.fit({ menton: [0, 10, 44] })]) {
    assert.deepEqual(carry(independent), independent);
    assert.deepEqual(carry(form), form);
  }
  assert.equal(map.refused, true);
  assert.deepEqual(notes.map(({ node, contract }) => [node, contract]), [["head", "a map from the form to the person"]]);
  assert.match(notes[0]!.detail, /unmeasured.*0 mm apart: #0 \(menton\).*#1 \(cervical\).*shifts 0,0,2 and 0,0,-1/);
});

// A cylindrical trunk holds the physical seating frame fixed while only
// the vertical separation between stationary throat constraints varies.
const trunk: Parameters<typeof seatHumanHead>[1] = {
  reach: { from: 0, root: 0, tip: 1, to: 2, depth: 0 },
  at: (p, t) => [40 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(t)), 30 * p - 40, 40 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(t))],
  frame: (p) => ({ origin: [0, 30 * p - 40, 0], side: [1, 0, 0], along: [0, 1, 0], front: [0, 0, 1] }),
  placeOf: ([, y]) => (y + 40) / 30,
  over: ([x, , z]) => AutoMovieGeometryMath.hypot(x, z) - 40,
  bearing: ([x, , z]) => ({ direction: AutoMovieGeometryMath.atan2(z, x) * 180 / Math.PI, out: AutoMovieGeometrySolidVector.unit([x, 0, z])! }),
};

const witnesses: readonly AutoMovieVector3Tuple[] = [
  [16, 29, 45], [24, 14, 34], [0, 8, 46], [0, 0, -40], [0, -2, 40],
];

function section(room: number, rise: number, jump = false) {
  const cervical: AutoMovieVector3Tuple = [0, 0, 40];
  const calls: number[] = [];
  const supports = prepareHumanThroatSupports((p) => {
    calls.push(p);
    return [0, -room + rise * (p / 0.7), 40];
  }, cervical, 0.5, 1e-9);
  assert.equal(new Set(calls).size, calls.length, "each physical support is sampled once");
  const goals: Pair[] = [
    [cervical, cervical, 1, "cervical"],
    [[0, 10, 52], [0, 10, 54], 1.29, "menton"],
    [[0, 50, 56], [0, 50, 57], 2.18, "glabella"],
    [[24, 32, 42], [24, 32, 43], undefined, "cheekbone"],
  ];
  const pairs: Pair[] = [...goals, ...supports.map(({ point, station, label, weight }): Pair =>
    [point, point, station, label, jump ? 1 : weight])];
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const field = prepareHumanHeadMap(pairs, ["cervical", "menton", "glabella", "cheekbone"], notes);
  const carry = field.fit();
  assert.deepEqual(notes, []);
  for (const [from, to] of goals) assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(carry(from), to)) < 1e-8);
  const raw = witnesses.map(carry);
  const ring = (y: number): AutoMovieVector3Tuple[] => [
    [0, y, -40], [40, y, 0], [0, y, 40], [-40, y, 0],
  ];
  const sections = raw.map((point, i) => {
    const row = ring(point[1]);
    row[i === 3 ? 0 : 2] = point;
    return row;
  });
  const rows = [ring(-30), ...sections.reverse(), ring(55)];
  const seated = seatHumanHead({ detail: 1, rows }, trunk, 40, 40);
  const placed = raw.map((_, i) => seated.rows[raw.length - i]![i === 3 ? 0 : 2]!);
  const displacement = (points: readonly AutoMovieVector3Tuple[]) =>
    points.flatMap((point, i) => AutoMovieGeometrySolidVector.sub(point, witnesses[i]!));
  return {
    labels: supports.map((support) => support.label),
    shift: [...displacement(raw), ...displacement(placed)],
  };
}

test.each([
  ["room", 0.5, 0.3, 1, 0, "throat(0)"],
  ["rise", 4, 0.5, 0, 1, "throat(0.7)"],
  ["clearance", 3, 2.5, 1, 0, "throat(0.7)"],
  ["half rise", 4, 1, 0, 1, "throat(mid)"],
] as const)("the %s threshold preserves both one-sided slopes before and after seating", (_, room, rise, dy, dr, label) => {
  const at = (step: number, jump = false) => section(room + dy * step, rise + dr * step, jump);
  const centre = at(0);
  assert.ok(!centre.labels.includes(label));
  const gap = (h: number, jump: boolean): number => {
    const a = at(-h, jump);
    const b = at(h, jump);
    assert.ok(!a.labels.includes(label) && b.labels.includes(label));
    return Math.max(...centre.shift.map((v, i) =>
      Math.abs((b.shift[i]! - v) / h - (v - a.shift[i]!) / h)));
  };
  // A fixed step in the field doubles the apparent slope discontinuity
  // at each halving. A released hold has a quadratic onset instead.
  const steps = [1 / 128, 1 / 256, 1 / 512];
  const smooth = steps.map((h) => gap(h, false));
  const control = steps.map((h) => gap(h, true));
  for (let i = 1; i < steps.length; ++i) {
    assert.ok(smooth[i]! < smooth[i - 1]!, JSON.stringify(smooth));
    assert.ok(control[i]! > control[i - 1]!, JSON.stringify(control));
  }
});
