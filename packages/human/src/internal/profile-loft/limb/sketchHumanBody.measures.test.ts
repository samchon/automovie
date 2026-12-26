import assert from "node:assert/strict";

import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { readHumanSkinMeasures } from "../../test/skin-rig/readHumanSkinMeasures";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { sketchHumanSkin } from "../sketchHumanSkin";
import { readHumanHip } from "./readHumanHip";
import { sketchHumanBody } from "./sketchHumanBody";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";
import { sliceHumanSkin } from "./sliceHumanSkin";
import { tapeHumanPoints } from "./tapeHumanPoints";

// Read the actual row edges before neighbouring parts are joined. A tape
// round an oblique arm has to lie in the plane across its long axis.
function tape(
  rows: readonly (readonly AutoMovieVector3Tuple[])[],
  centre: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
): number {
  const side = V.unit(V.cross(axis, [0, 0, 1]))!;
  const front = V.unit(V.cross(side, axis))!;
  const cut: [number, number][] = [];
  const edge = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): void => {
    const low = V.dot(V.sub(a, centre), axis);
    const high = V.dot(V.sub(b, centre), axis);
    if ((low < 0) === (high < 0)) return;
    const point = V.add(a, V.scale(V.sub(b, a), low / (low - high)));
    cut.push([V.dot(point, side), V.dot(point, front)]);
  };
  rows.forEach((row, i) => row.forEach((point, j) => {
    edge(point, row[(j + 1) % row.length]!);
    if (i) edge(point, rows[i - 1]![j]!);
  }));
  assert.ok(cut.length >= 3);
  return tapeHumanPoints(cut);
}

const PEOPLE = ["child", "averageWoman", "largeMan"] as const;

type Edge = readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple];

/** Every edge of a closed, triangulated sketch, exactly once. */
function edges({ rows, start, end }: IHumanSkinSketch, flip: boolean): Edge[] {
  assert.ok(start && end);
  const edges: Edge[] = [];
  rows.forEach((row, i) => row.forEach((a, j) => {
    const k = (j + 1) % row.length;
    const b = row[k]!;
    edges.push([a, b], [a, i === 0 ? start : rows[i - 1]![j]!]);
    if (i > 0) edges.push(flip ? [a, rows[i - 1]![k]!] : [b, rows[i - 1]![j]!]);
    if (i + 1 === rows.length) edges.push([a, end]);
  }));
  return edges;
}

/** Heights on the median, including edges in the plane and both ends of a chord. */
function floorOf(edges: readonly Edge[]): number {
  let bottom = Infinity;
  for (const [a, b] of edges) {
    if (a[0] === 0) bottom = Math.min(bottom, a[1]);
    if (b[0] === 0) bottom = Math.min(bottom, b[1]);
    if (a[0] * b[0] < 0)
      bottom = Math.min(bottom, a[1] + (b[1] - a[1]) * a[0] / (a[0] - b[0]));
  }
  return bottom;
}

// Between consecutive vertex heights the cut points are affine in height.
// Each projected width is convex there, hence so is the taut perimeter by
// Cauchy's formula (https://arxiv.org/abs/1604.05815, Theorem 1). On the
// isolated calf the largest tape occurs at an endpoint of such an interval.
function belly(edges: readonly Edge[], ankle: number, knee: number, target: number) {
  const grid = (a: number, b: number): number[] =>
    Array.from({ length: 49 }, (_, i) => a + (b - a) * i / 48);
  const ordered = edges.map(([a, b]): Edge => a[1] < b[1] ? [a, b] : [b, a])
    .filter(([a, b]) => a[1] <= knee && b[1] >= ankle)
    .sort(([a], [b]) => a[1] - b[1]);
  function read(levels: number[]) {
    const active = new Set<Edge>();
    let next = 0;
    return levels.map((y) => {
      while (next < ordered.length && ordered[next]![0][1] <= y) active.add(ordered[next++]!);
      const points: [number, number][] = [];
      for (const edge of active) {
        const [a, b] = edge;
        if (b[1] < y) active.delete(edge);
        else if (b[1] === a[1]) points.push([a[0], a[2]], [b[0], b[2]]);
        else {
          const t = (y - a[1]) / (b[1] - a[1]);
          points.push([a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2])]);
        }
      }
      assert.ok(points.length >= 3);
      return { y, girth: tapeHumanPoints(points) };
    });
  }
  const sub = read(grid(ankle + (knee - ankle) * 0.7, knee))
    .reduce((a, b) => a.girth <= b.girth ? a : b).y;
  const sampled = read(grid(ankle, sub)).reduce((a, b) => a.girth >= b.girth ? a : b);
  const events = new Set([ankle, sub]);
  for (const edge of ordered)
    for (const [, y] of edge) if (y > ankle && y < sub) events.add(y);
  const peak = read([...events].sort((a, b) => a - b)).reduce((a, b) => a.girth >= b.girth ? a : b);
  return { sampled, peak, asked: read([target])[0]!, step: (sub - ankle) / 48 };
}

test.each(PEOPLE)(
  "the lower trunk and both calf tapes agree with the survey on %s",
  (name): void => {
    const { joints, stated, sketches: { leg, trunk } } = layout(name);
    assert.ok(leg && trunk && trunk.start);
    const ankle = joints.leftFoot![1];
    const knee = joints.leftLowerLeg![1];
    const target = ankle + stated.inseam;
    const misses: string[] = [];
    for (const flip of [false, true]) {
      const side = edges(leg, flip);
      const firstLeg = floorOf(side);
      const firstTrunk = floorOf(edges(trunk, flip));
      const firstRow = Math.min(...trunk.rows[0]!.filter(([x]) => x === 0).map(([, y]) => y));
      const floor = Math.min(firstLeg, firstTrunk);
      if (Math.abs(floor - target) > Math.max(2, 0.005 * stated.inseam))
        misses.push(`inseam ${floor - target} mm: leg ${firstLeg - target}, trunk ${firstTrunk - target}, cap ${trunk.start[1] - target}, row ${firstRow - target}`);
      const { sampled, peak, asked, step } = belly(side, ankle, knee, stated.calfHeight);
      assert.ok(peak.girth >= sampled.girth);
      for (const { y, girth } of [sampled, peak]) {
        const height = y - stated.calfHeight;
        const size = girth - stated.calfCircumference;
        if (Math.abs(height) > Math.max(2, stated.calfHeight * 0.005) ||
          Math.abs(size) > Math.max(2, stated.calfCircumference * 0.005))
          misses.push(`calf height ${height}, girth ${size}, girth at requested height ${asked.girth - stated.calfCircumference}, grid ${step} mm`);
      }
    }
    assert.deepEqual(misses, []);
  },
);

function layout(name: (typeof PEOPLE)[number]) {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const known = humanBodyAnatomyResolve(params);
  // The same simultaneous changes as the final surface test. A single
  // edit cannot detect a later constraint overwriting an earlier fit.
  const stated = {
    ...known,
    highHipCircumference: (known.waistCircumference + known.hipCircumference) / 2,
    forearmBreadth: 2 * 0.1749 * known.forearmCircumference,
    forearmDepth: 2 * 0.1365 * known.forearmCircumference,
  };
  (Object.keys(stated) as (keyof typeof stated)[]).forEach((key, i) => {
    if (key !== "sex" && /Circumference|Breadth|Depth/u.test(key))
      stated[key] = stated[key]! * (i % 2 ? 1.03 : 0.97);
  });
  const person = { ...params, body: { ...params.body, anatomy: stated } };
  const joints = humanCanonicalJointsOf(person);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(person);
  return { joints, body, stated, ...sketchHumanSkin(joints, body, humanHeadAnatomyResolve(person, body)) };
}

test.each(PEOPLE)(
  "a perturbed survey reaches its landmarks before joining the sketches on %s",
  (name) => {
    const { joints, stated, sketches: { arm, trunk, leg }, notes } = layout(name);
    assert.ok(arm && trunk && leg);
    const levels = (a: number, b: number): number[] =>
      Array.from({ length: 49 }, (_, i) => a + i * (b - a) / 48);
    const hips = [trunk.rows, leg.rows];
    const seat = levels(stated.glutealFurrowHeight, joints.spine![1])
      .map((y) => ({ y, back: Math.min(...sliceHumanSkin(y, hips).map(([, z]) => z)) }))
      .reduce((a, b) => a.back <= b.back ? a : b).y;
    const bust = levels(joints.spine![1], joints.leftUpperArm![1])
      .map((y) => ({ y, front: Math.max(...sliceHumanSkin(y, [trunk.rows]).map(([, z]) => z)) }))
      .reduce((a, b) => a.front >= b.front ? a : b).y;
    const waist = levels((joints.hips![1] + joints.spine![1]) / 2, bust)
      .map((y) => ({ y, girth: readHumanHip(y, [trunk.rows])[0] }))
      .reduce((a, b) => a.girth <= b.girth ? a : b);
    const delta = V.sub(joints.leftLowerArm!, joints.leftUpperArm!);
    const top = V.add(joints.leftUpperArm!, V.scale(delta,
      (stated.axillaHeight - joints.leftUpperArm![1]) / delta[1]));
    // Integrate the back of the trunk only where it crosses this interval.
    let back = 0;
    for (let i = 1; i < trunk.rows.length; ++i) {
      const a = trunk.rows[i - 1]![0]!;
      const b = trunk.rows[i]![0]!;
      const above = Math.min(Math.max(a[1], b[1]), stated.cervicaleHeight);
      const below = Math.max(Math.min(a[1], b[1]), waist.y);
      if (above > below) back += V.norm(V.sub(b, a)) * (above - below) / Math.abs(b[1] - a[1]);
    }
    const observed = {
      highHipCircumference: readHumanHip((seat + waist.y) / 2, hips)[0],
      hipCircumference: readHumanHip(seat, hips)[0],
      waistCircumference: waist.girth,
      backNeckToWaist: back,
      axillaryArmCircumference: tape(arm.rows, top, delta),
      upperArmCircumference: tape(arm.rows, V.add(joints.leftUpperArm!, V.scale(delta, 0.5)), delta),
    };
    const misses = (Object.keys(observed) as (keyof typeof observed)[]).flatMap((key) => {
      const error = observed[key] - stated[key];
      // Keep the final skin's 2 mm chord or half-percent tape budget.
      if (Math.abs(error) <= Math.max(2, 0.005 * stated[key])) return [];
      const findings = notes.filter((note: IAutoMovieConstructionDiagnostic) => note.detail.includes(key));
      return [{ key, error, findings }];
    });
    assert.deepEqual(misses, []);
  },
);

// Keep each piece separate. The two triangulations distinguish a choice of
// diagonal from a change already present in the section coordinates.
function sections(parts: readonly IHumanSkinSketch[], flip: boolean) {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { rows, start, end } of parts) {
    assert.ok(start && end);
    const add = ([x, y, z]: AutoMovieVector3Tuple): number =>
      positions.push(z / 1000, y / 1000, -x / 1000) / 3 - 1;
    const first = add(start);
    const last = add(end);
    const width = rows[0]!.length;
    rows.forEach((row, i) => {
      assert.equal(row.length, width);
      const base = positions.length / 3;
      for (const point of row) add(point);
      for (let j = 0; j < width; ++j) {
        const a = base + j;
        const b = base + (j + 1) % width;
        if (!i) indices.push(first, b, a);
        else if (flip) indices.push(a - width, b - width, a, a, b - width, b);
        else indices.push(a - width, b - width, b, a - width, b, a);
        if (i + 1 === rows.length) indices.push(last, a, b);
      }
    });
  }
  return { positions, indices };
}

test.each(PEOPLE)(
  "the same survey tapes crossed section rows in either direction on %s",
  (name) => {
    const { joints, stated, sketches, notes } = layout(name);
    // Paired measurements in readHumanSkinMeasures take the left side and
    // reflect it at the hip. The trunk and head already include both sides.
    const parts = ["trunk", "head", "arm", "thumb", "leg", "foot"].map((part) => sketches[part]!);
    const readings = [false, true].map((flip) => readHumanSkinMeasures({
      ...sections(parts, flip), joints, stated,
    }));
    const errors: string[] = [];
    for (const key of Object.keys(stated) as (keyof typeof stated)[]) {
      if (key === "sex" || key === "acrossBackShoulderWidth") continue;
      const asked = stated[key];
      if (asked === undefined) continue;
      const values = readings.map((read) => read[key]);
      if (values.every((value) => typeof value === "string")) continue;
      const deltas = values.map((value) => typeof value === "number" ? value - asked : value);
      if (deltas.every((delta) => typeof delta === "number" && Math.abs(delta) <= Math.max(2, 0.005 * asked))) continue;
      const reports = notes.filter(({ detail }) => detail.includes(key)).map(({ detail }) => detail);
      errors.push(`${key} ${deltas.join(" / ")} mm ${reports.join(", ")}`);
    }
    assert.deepEqual(errors, []);
  },
);

test.each(PEOPLE)(
  "independent thumb and heel calipers change their sections or give a finding on %s",
  (name) => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const joints = humanCanonicalJointsOf(params);
    const measures = humanBodyAnatomyResolve(params);
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const thumb = (body: IAutoMovieHumanBodyMeasures) => sketchHumanHand(joints, body, notes).digits.thumb!;
    const heel = (body: IAutoMovieHumanBodyMeasures) =>
      sketchHumanFoot(joints, body, { girdle: body.ankleCircumference / (2 * Math.PI) }, notes).parts.foot!;
    const lost: string[] = [];
    for (const [key, draw] of [["thumbBreadth", thumb], ["heelBreadth", heel]] as const) {
      const baseline = draw(measures);
      for (const share of [0.85, 1.15]) {
        const asked = measures[key] * share;
        const first = notes.length;
        const changed = draw({ ...measures, [key]: asked });
        const reported = notes.slice(first).some(({ detail }) => detail.includes(key));
        if (!reported && changed.rows.length === baseline.rows.length && changed.rows.every((row, i) =>
          row.length === baseline.rows[i]!.length && row.every((point, j) =>
            point.every((value, axis) => Object.is(value, baseline.rows[i]![j]![axis])))))
          lost.push(`${key}: ${measures[key]} to ${asked} mm`);
      }
      assert.deepEqual(draw(measures), baseline);
    }
    assert.deepEqual(lost, []);
  },
);

test.each(PEOPLE)(
  "the stated back arc and both wrist axes reach the drawing independently on %s",
  (name): void => {
    const { joints, stated, body, sketches, face } = layout(name);
    const lost: string[] = [];
    for (const key of Object.keys(stated) as (keyof typeof stated)[])
      if (!Object.is(stated[key], body[key]))
        lost.push(`${key}: requested ${stated[key]}, resolved ${body[key]}`);
    const rows: IHumanSkinSketch["rows"] = sketches.trunk!.rows;
    function levels(a: number, b: number): number[] {
      return Array.from({ length: 49 }, (_, i) => a + i * (b - a) / 48);
    }
    const bust: number = levels(joints.spine![1], joints.leftUpperArm![1])
      .map((y) => ({ y, front: Math.max(...sliceHumanSkin(y, [rows]).map(([, z]) => z)) }))
      .reduce((a, b) => a.front >= b.front ? a : b).y;
    const waist: number = levels((joints.hips![1] + joints.spine![1]) / 2, bust)
      .map((y) => ({ y, girth: readHumanHip(y, [rows])[0] }))
      .reduce((a, b) => a.girth <= b.girth ? a : b).y;
    function behind(y: number): number {
      return Math.min(...sliceHumanSkin(y, [rows]).map(([, z]) => z));
    }
    const drop: number = stated.cervicaleHeight - waist;
    const step: number = behind(stated.cervicaleHeight) - behind(waist);
    const chord: number = Math.sqrt(drop * drop + step * step);
    function changed(key: "backNeckToWaist" | "wristSkinBreadth" | "wristDepth", update: Partial<IAutoMovieHumanBodyMeasures>): boolean {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const next = sketchHumanBody(joints, { ...body, ...update }, face.sketches.head!, notes);
      const part: string = key === "backNeckToWaist" ? "trunk" : "arm";
      const before: IHumanSkinSketch["rows"] = sketches[part]!.rows;
      const after: IHumanSkinSketch["rows"] = next[part]!.rows;
      return notes.some(({ detail }) => detail.includes(key)) || after.length !== before.length ||
        after.some((row, i) => row.length !== before[i]!.length || row.some((point, j) =>
          point.some((value, axis) => !Object.is(value, before[i]![j]![axis]))));
    }
    if (!changed("backNeckToWaist", { backNeckToWaist: body.backNeckToWaist * 1.1 }))
      lost.push(`backNeckToWaist ${body.backNeckToWaist} unchanged, vertical ${drop}, straight ${chord}, stated height gap ${body.cervicaleHeight - body.waistHeight}`);
    const { wristSkinBreadth: width, wristDepth: depth, wristCircumference: perimeter } = body;
    // Scaling both axes by an exact power of two preserves their ratio.
    // A caliper beyond half the perimeter requires a finding.
    assert.ok(2 * width > perimeter / 2);
    if (!changed("wristSkinBreadth", { wristSkinBreadth: 2 * width, wristDepth: 2 * depth }))
      lost.push(`wrist axes ${width} and ${depth} doubled without a finding at perimeter ${perimeter}`);
    if (!changed("wristDepth", { wristDepth: 1.1 * depth }))
      lost.push("wristDepth ignored even when the ratio changes");
    assert.deepEqual(lost, []);
  },
);
