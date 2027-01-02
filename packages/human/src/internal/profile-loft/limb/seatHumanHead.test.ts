import assert from "node:assert/strict";

import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanSuprasternaleForward } from "../../head/head-joints/humanSuprasternaleForward";
import { leanHumanNeckTape } from "../../measure-landmarks/leanHumanNeckTape";
import { placeHumanNeckTape } from "../../measure-landmarks/placeHumanNeckTape";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanHead } from "../face/drawHumanHead";
import { floorHumanChin } from "../face/floorHumanChin";
import { layHumanFace } from "../face/layHumanFace";
import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import { frameHumanLimb } from "./frameHumanLimb";
import { guideHumanTrunk } from "./guideHumanTrunk";
import { layHumanTrunk } from "./layHumanTrunk";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { seatHumanHead } from "./seatHumanHead";
import { squareHumanNeckTape } from "./squareHumanNeckTape";
import { tapeHumanNeckBase } from "./tapeHumanNeckBase";
import { tapeHumanPlane } from "./tapeHumanPlane";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Radius of a neck, and the ways of the throat and the nape from its bones, of which the throat is the nearer one. */
const NECK: number = 40;
const DEEP: { readonly front: number; readonly back: number } = { front: 38, back: 62 };
/** Radius of the trunk where the neck ends, and the degrees by which the shoulders fall from there. */
const FOOT: number = 50;
const FALL: number = 20 * Math.PI / 180;
/** Millimetres between two joints of the upright bone. */
const BONE: number = 200;
const [FIRST, TIP]: readonly [number, number] = [2.83, 3.4];
const TURNS: readonly number[] = Array.from({ length: 36 }, (_, i) => 10 * i - 90);
/** The nearest point of the trunk is looked for on a net of points. */
const NET: number = 0.6;

/** Half breadth of the shoulders, which widen below the neck alone. The throat and the nape are upright. */
const wide = (place: number): number => FOOT + Math.max(0, BONE * (3 - place)) * AutoMovieGeometryMath.cos(FALL) / AutoMovieGeometryMath.sin(FALL);
function radiusOf(place: number, angle: number): number {
  const [cos, sin]: [number, number] = [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
  return 1 / AutoMovieGeometryMath.hypot(cos / wide(place), sin / (sin > 0 ? DEEP.front : DEEP.back));
}
const at = (place: number, turn: number): AutoMovieVector3Tuple => {
  const angle: number = turn * Math.PI / 180;
  const radius: number = radiusOf(place, angle);
  return [radius * AutoMovieGeometryMath.cos(angle), BONE * place, radius * AutoMovieGeometryMath.sin(angle)];
};
const TRUNK: Parameters<typeof seatHumanHead>[1] = {
  reach: { from: 0, root: 1, tip: TIP, to: 5, depth: 0 }, at,
  placeOf: ([, y]) => y / BONE,
  frame: (place) => ({ origin: [0, BONE * place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] }),
  bearing: ([x, , z]) => ({ direction: AutoMovieGeometryMath.atan2(z, x) * 180 / Math.PI, out: AutoMovieGeometrySolidVector.unit([x, 0, z])! }),
  over: ([x, y, z]) => AutoMovieGeometryMath.hypot(x, z) - radiusOf(y / BONE, AutoMovieGeometryMath.atan2(z, x)),
};

/** Shortest way from a point to the trunk's skin. */
function wayTo(point: AutoMovieVector3Tuple): number {
  let least: number = Infinity;
  for (let place: number = 2.4; place <= 3.4; place += 0.01) for (let turn: number = -180; turn < 180; turn += 3)
    least = Math.min(least, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(at(place, turn), point)));
  return least;
}

test("the root of the head begins as deep under every skin of the trunk as the join asks", (): void => {
  // The head's own root is narrower than the shoulders, so it lies far inside them already.
  const { rows: [first], start } = seatHumanHead({ detail: 1, rows: [TURNS.map((turn): AutoMovieVector3Tuple => {
    // It leans over the sections of the trunk, too.
    const place: number = FIRST + 0.1 * AutoMovieGeometryMath.sin(turn * Math.PI / 180);
    const [x, y, z]: AutoMovieVector3Tuple = at(place, turn);
    return [x * FOOT / wide(place), y, z];
  })] }, TRUNK, NECK, NECK);
  const shallow: string[] = first!.map(wayTo).flatMap((way, i) => (way < HUMAN_HEAD_REACH.depth * NECK - NET ? [`${way.toFixed(2)} mm in the direction ${TURNS[i]}`] : []));
  assert.deepEqual(shallow, []);
  // The point that closes the root lies inside the ring, round which its faces go once.
  const turned: number[] = first!.map((point, i) => AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(point, start!), AutoMovieGeometrySolidVector.sub(first![(i + 1) % first!.length]!, start!))[1]);
  assert.ok(turned.every((one) => one < 0), `${turned.map((one) => one.toFixed(2)).join(" ")}`);
});

test("the jaw and the floor under the chin stay where they stand off the neck", (): void => {
  // Half a neck's radius before the skin, both under and over the place at which the neck of the trunk ends.
  const stand = (place: number): AutoMovieVector3Tuple[] => TURNS.map((turn) => {
    const point: AutoMovieVector3Tuple = at(place, turn);
    return AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(TRUNK.bearing(point, place).out, NECK / 2));
  });
  const rows: AutoMovieVector3Tuple[][] = [TURNS.map((turn) => at(FIRST, turn)), stand(TIP - 0.2), stand(TIP + 0.05), stand(TIP + 0.3)];
  const { rows: [, ...seated] } = seatHumanHead({ detail: 1, rows }, TRUNK, NECK, NECK);
  // ESTIMATE: a tenth of a millimetre is not seen.
  for (const [i, row] of seated.entries()) for (const [k, point] of row.entries()) assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, rows[i + 1]![k]!)) < 0.1, `row ${i}: ${point} for ${rows[i + 1]![k]}`);
});

test.each([0, 100])("a root straddling the end plane still closes entirely inside one neck section at offset %i", (offset) => {
  const root = TURNS.map((turn): AutoMovieVector3Tuple => {
    const angle = turn * Math.PI / 180;
    const place = TIP - 0.1 + 0.2 * AutoMovieGeometryMath.sin(angle);
    return [80 * AutoMovieGeometryMath.cos(angle), BONE * place, offset + 80 * AutoMovieGeometryMath.sin(angle)];
  });
  const trunk: typeof TRUNK = {
    ...TRUNK, reach: { ...TRUNK.reach, to: TIP + 0.05 },
    at(place, turn) {
      assert.ok(place >= 0 && place <= TIP + 0.05, String(place));
      return at(place, turn);
    },
    placeOf: (point) => point[1] > BONE * (TIP + 0.05) ? null : TRUNK.placeOf(point),
  };
  const seated = seatHumanHead({ detail: 1, rows: [root] }, trunk, NECK, NECK);
  const row = seated.rows[0]!;
  const centre = seated.start!;
  const place = centre[1] / BONE;
  assert.ok(place < TIP);
  for (const [i, point] of row.entries()) {
    assert.ok(Math.abs(point[1] - centre[1]) < 1e-9);
    assert.ok(wayTo(point) >= HUMAN_HEAD_REACH.depth * NECK - NET);
    const next = row[(i + 1) % row.length]!;
    assert.ok(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(point, centre), AutoMovieGeometrySolidVector.sub(next, centre))[1] < 0);
  }
});

test("a doubly wound projection still makes one closing fan", () => {
  const row = TURNS.map((turn) => at(FIRST, 2 * turn + 90));
  const { rows, start } = seatHumanHead({ detail: 1, rows: [row] }, TRUNK, NECK, NECK);
  const rays = rows[0]!.map((p) => AutoMovieGeometrySolidVector.sub(p, start!));
  let angle = 0;
  for (const [i, ray] of rays.entries()) {
    const next = rays[(i + 1) % rays.length]!;
    const sine = -AutoMovieGeometrySolidVector.cross(ray, next)[1];
    assert.ok(sine > 0);
    angle += AutoMovieGeometryMath.atan2(sine, AutoMovieGeometrySolidVector.dot(ray, next));
  }
  assert.ok(Math.abs(angle - 2 * Math.PI) < 1e-9);
});

test("the root of the head leaves the skin of the neck without a slope", (): void => {
  // At a tenth of its way down a root with a slope would already lie a tenth of its depth under the skin.
  const place: number = TIP - 0.1 * (TIP - FIRST);
  const { rows: [, row, on] } = seatHumanHead({ detail: 1, rows: [FIRST, place, TIP].map((one) => TURNS.map((turn) => at(one, turn))) }, TRUNK, NECK, NECK);
  for (const point of row!) {
    const off: number = TRUNK.over(point, place);
    assert.ok(off < 0 && off > -0.02 * DEEP.back, `${off.toFixed(2)} mm`);
  }
  for (const [i, point] of on!.entries()) assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, at(TIP, TURNS[i]!))) < 1e-9);
});

test("the buried nape leaves the straight neck without adding curvature at the join", () => {
  // On a straight meridian the normal offset divided by the square of
  // the distance tends to half the change in curvature. Halving the
  // distance must reduce that estimate for a smooth departure. Check
  // the unchanged quadratic throat on the same sections as a control.
  const rows = [FIRST, TIP - 2 / BONE, TIP - 1 / BONE, TIP].map(
    (place) => TURNS.map((turn) => at(place, turn)),
  );
  const { rows: seated } = seatHumanHead({ detail: 1, rows }, TRUNK, NECK, NECK);
  const offset = (row: number, column: number) => Math.abs(seated[row]![column]![2] - rows[row]![column]![2]);
  const back = TURNS.indexOf(-90);
  const front = TURNS.indexOf(90);
  assert.ok(offset(3, back) < 1e-10);
  assert.ok(offset(2, back) > 0);
  assert.ok(offset(2, back) + 1e-10 < offset(1, back) / 4);
  assert.ok(offset(2, front) > 0);
  assert.ok(Math.abs(offset(2, front) - offset(1, front) / 4) < 1e-10);
});

test.each([12, 24])("a missing root stops after the first %s points and an exterior root seats inside", (n): void => {
  const ring: AutoMovieVector3Tuple[] = Array.from({ length: n }, (_, i) => {
    const turn: number = 2 * Math.PI * i / n;
    return [80 * AutoMovieGeometryMath.cos(turn), 600, 80 * AutoMovieGeometryMath.sin(turn)];
  });
  const head = { detail: 1, rows: [ring, ring.map(([x, , z]): AutoMovieVector3Tuple => [x, 700, z])] };
  let projections: number = 0;
  let reads: number = 0;
  const cylinder: typeof TRUNK = {
    ...TRUNK,
    at(place, turn) {
      ++reads;
      const angle: number = turn * Math.PI / 180;
      return [40 * AutoMovieGeometryMath.cos(angle), BONE * place, 40 * AutoMovieGeometryMath.sin(angle)];
    },
    over: ([x, , z]) => AutoMovieGeometryMath.hypot(x, z) - 40,
  };
  assert.equal(seatHumanHead(head, { ...cylinder, placeOf: () => { ++projections; return null; } }, 40, 40), head);
  assert.equal(projections, n);
  assert.equal(reads, 0);
  const { rows, start } = seatHumanHead(head, cylinder, 40, 40);
  assert.equal(reads, 25 * 13);
  for (const point of [...rows[0]!, start!]) assert.ok(cylinder.over(point, 3) < -28.552);
  assert.deepEqual(rows[1], head.rows[1]);
});

test.each([12, 24])("one projection seats each of %i columns against an eccentric neck above its tip", (n) => {
  const centre = 5;
  const ring = (place: number, radius: number) => Array.from({ length: n }, (_, i): AutoMovieVector3Tuple => {
    const angle = 2 * Math.PI * i / n;
    return [radius * AutoMovieGeometryMath.cos(angle), BONE * place, centre + radius * AutoMovieGeometryMath.sin(angle)];
  });
  const place = (TIP + TRUNK.reach.to) / 2;
  const root = ring(FIRST, NECK);
  const above = ring(place, NECK + 3);
  const reference = ring(place, NECK);
  let reads = 0;
  const trunk: typeof TRUNK = {
    ...TRUNK,
    over: ([x, y, z], _, contact) => {
      ++reads;
      const r = AutoMovieGeometryMath.hypot(x, z - centre);
      contact?.([x * NECK / r, y, centre + (z - centre) * NECK / r]);
      return r - NECK;
    },
  };
  const [, row] = seatHumanHead({ detail: 1, rows: [root, above] }, trunk, NECK, NECK).rows;
  for (const [i, point] of row!.entries())
    if (i === 0 || i >= n / 2) assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, reference[i]!)) < 1e-9);
  assert.deepEqual(row![n / 4], above[n / 4]);
  assert.ok(reads <= n);
});

test.each([12, 24])("the vault above the atlas costs no projections on %i meridians", (n) => {
  const ring = (place: number) => Array.from({ length: n }, (_, i) => at(place, 360 * i / n - 90));
  const rows = [ring(FIRST), ring(TIP), ...Array.from({ length: n }, (_, i) => ring(TRUNK.reach.to + i / n))];
  const lower = seatHumanHead({ detail: 1, rows: rows.slice(0, 2) }, TRUNK, NECK, NECK);
  let projected = 0;
  let sections = 0;
  const seated = seatHumanHead({ detail: 1, rows }, {
    ...TRUNK,
    placeOf: (point) => { ++projected; return TRUNK.placeOf(point); },
    at: (place, turn) => { ++sections; return at(place, turn); },
  }, NECK, NECK);
  assert.deepEqual(seated.start, lower.start);
  assert.deepEqual(seated.rows, [...lower.rows, ...rows.slice(2)]);
  // The first two rings need one projection per column. Only the
  // root search and a single posterior contact need a section.
  assert.equal(projected, 2 * n);
  assert.ok(sections <= 25 * 13 + 1);
  for (let i = 2; i < rows.length; ++i) assert.equal(seated.rows[i], rows[i]);
});

test("the nape of a rounded section keeps its tangent between a sloping back and a vertical neck", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 0]], [0, 0, 1]);
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const section = guideHumanTrunk({
    middle: () => [0, 0],
    radius: (p, turn) => turn >= 0 ? 50 : 50 + 5 * Math.max(0, 3 - p) ** 2,
  }, {
    stations: [
      { ...station, place: 0, section: "waist", median: { behind: -95 } },
      { ...station, place: 1, section: "chest" },
      { ...station, place: 2, corner: "front" },
      { ...station, place: 3, corner: "behind" },
    ],
    reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 },
    swellings: {},
  }, frame, 0, false);
  // The back chord falls 45 mm over 300 mm. Continuing it to the
  // landmark would leave a turn of atan(45/300) in the median.
  const rear = (place: number) => section.radius(place, -90);
  assert.ok(Math.abs(rear(2) - 65) < 1e-9);
  assert.equal(rear(3), 50);
  assert.equal(rear(3.5), 50);
  const step = 1e-5;
  const left = (rear(3) - rear(3 - step)) / (100 * step);
  const right = (rear(3 + step) - rear(3)) / (100 * step);
  assert.ok(Math.abs(left) < 1e-5 && Math.abs(right) < 1e-5, JSON.stringify({ left, right }));
});

test.each([0, 5, 10])("a rising nape with %i mm initial offset advances no more than its height", (offset) => {
  const root = TURNS.map((turn) => at(FIRST, turn));
  // A parabola leaves the vertical neck with zero slope and reaches
  // a unit slope at the atlas. Its skin advances at most 4 mm over
  // any 4 mm rise. Seating must not turn that departure into a shelf.
  const rise = NECK / 2;
  const rows = Array.from({ length: rise + 1 }, (_, up) => TURNS.map((turn) => {
    const place = TRUNK.reach.to - (rise - up) / BONE;
    const point = at(place, turn);
    const gap = offset + up * up / (2 * rise);
    return AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(TRUNK.bearing(point, place).out, gap));
  }));
  const seated = seatHumanHead({ detail: 1, rows: [root, ...rows] }, TRUNK, NECK, NECK);
  const back = seated.rows.slice(1).map((row) => row[0]![2]);
  for (let i = 4; i < back.length; ++i)
    assert.ok(Math.abs(back[i]! - back[i - 4]!) <= 4, JSON.stringify({ offset, i, back }));
  assert.deepEqual(seated.rows.at(-1), rows.at(-1));
});

test.each([12, 24])("the nape of a parallel offset leaves the fitted section only over its round on %i columns", (count) => {
  // Join the parallel offset with zero slope and curvature at both ends
  // using the C2 quintic (peak second derivative 10/(sqrt(3) h^2) <= 1/10).
  const round = Math.sqrt((10 / Math.sqrt(3)) * 10 * 1.6);
  const ring = (place: number, gap: number) => Array.from({ length: count }, (_, i) => {
    const p = at(place, 360 * i / count - 90);
    return AutoMovieGeometrySolidVector.add(p, AutoMovieGeometrySolidVector.scale(TRUNK.bearing(p, place).out, gap));
  });
  const rows = [ring(FIRST, 0), ...[round, round / 2, 0].map((below) => ring(TRUNK.reach.to - below / BONE, 1.6))];
  let samples = 0;
  const actual = seatHumanHead({ detail: 1, rows }, {
    ...TRUNK,
    at(place, turn) {
      ++samples;
      return at(place, turn);
    },
  }, NECK, NECK);
  for (const [i, gap] of [0, 0.8, 1.6].entries()) {
    const [x, y, z] = actual.rows[i + 1]![0]!;
    assert.ok(Math.abs(z + DEEP.back + gap) < 1e-9, JSON.stringify({ x, y, z, gap }));
    assert.equal(y, rows[i + 1]![0]![1]);
  }
  assert.equal(actual.rows[3], rows[3]);
  // The measured terminal gap is shared by both transition rows.
  assert.ok(samples <= 25 * 13 + 1, String(samples));
});

test.each(["parallel", "diverging"] as const)("the side leaves the neck for the ear without a ledge at the atlas on a %s profile", (profile) => {
  const root = TURNS.map((turn) => at(FIRST, turn));
  // A parallel skin 3 mm proud of the tube has no turn of its own.
  // A skull leaving the neck on a parabola has a finite slope
  // there. Its own tightest radius is 4/3 of the neck radius.
  // Include both sides of the last plane in the same meridian.
  const rows = Array.from({ length: 10 }, (_, i) => TURNS.map((turn) => {
    const up = 3 * (i - 8);
    const place = TRUNK.reach.to + up / BONE;
    const point = at(place, turn);
    const scale = 1 + up / NECK;
    const gap = profile === "parallel" ? 3 : 3 * NECK / 8 * (scale * scale);
    return AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(TRUNK.bearing(point, place).out, gap));
  }));
  const seated = seatHumanHead({ detail: 1, rows: [root, ...rows] }, TRUNK, NECK, NECK);
  // The oblique tape rises behind the ear. Keep the same 10 mm
  // round (17 degrees over 3 mm) from the side to the nape.
  const steps: { turn: number; peak: number; radii: number[] }[] = [];
  for (const [k, turn] of TURNS.entries()) {
    if (turn > 0) break;
    const line = seated.rows.slice(1).map((row) => row[k]!);
    const radii = line.map(([x, , z]) => AutoMovieGeometryMath.hypot(x, z));
    const slopes = radii.slice(1).map((r, i) => AutoMovieGeometryMath.atan2(r - radii[i]!, 3));
    const peak = Math.max(...slopes.slice(1).map((s, i) => Math.abs(s - slopes[i]!))) * 180 / Math.PI;
    if (!(peak < 17)) steps.push({ turn, peak, radii });
    assert.deepEqual(line.at(-1), rows.at(-1)![k]);
  }
  assert.deepEqual(steps, []);
});

test.each([-1, 1])("a neck section meeting the side from direction %i leaves no corner", (sign) => {
  const root = TURNS.map((turn) => at(FIRST, turn));
  // Two straight profiles cross halfway up the exposed neck. The
  // taper moves by 1.5 mm in 3 mm of height, well within contact
  // range on both sides of the crossing. Neither profile has a bend.
  const place = (TIP + TRUNK.reach.to) / 2;
  const rows = [-3, 0, 3].map((up) => TURNS.map((turn) => {
    const point = at(place + up / BONE, turn);
    return AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(TRUNK.bearing(point, place).out, sign * up / 2));
  }));
  const seated = seatHumanHead({ detail: 1, rows: [root, ...rows] }, TRUNK, NECK, NECK);
  const side = TURNS.indexOf(0);
  const line = seated.rows.slice(1).map((row) => row[side]!);
  const a = AutoMovieGeometrySolidVector.sub(line[1]!, line[0]!);
  const b = AutoMovieGeometrySolidVector.sub(line[2]!, line[1]!);
  const turn = AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(a, b)), AutoMovieGeometrySolidVector.dot(a, b)) * 180 / Math.PI;
  assert.ok(turn < 17, JSON.stringify({ turn, line }));
  assert.deepEqual(line[1], rows[1]![side]);
});

function drawNeck(name: "averageWoman" | "averageMan" | "luiza" | "karim" | "kojo" | "oscar" | "caio" | "jun") {
  const params = name === "averageWoman" || name === "averageMan"
    ? HUMAN_TEST_PEOPLE[name].params : HUMAN_CAST[name]!.parameters;
  const body = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, body);
  const joints = humanCanonicalJointsOf(params);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const chin = floorHumanChin(joints.leftEye!, body, identity);
  const trunk = layHumanTrunk(joints, body, notes, undefined, chin);
  const draw = prepareHumanBodyDrawing(body);
  const { head, lids, mouth } = layHumanFace(joints, body, identity, trunk.neck, notes);
  // The drawing shifts nominal rows to follow the two jaw folds.
  // Keep the actual stations on the posterior columns for comparison
  // with the continuous skin at the same points.
  const stations = new Map<number, number[]>();
  const raw = drawHumanHead({ ...head, at(place, turn) {
    if (turn >= -42 && turn <= 0) {
      const line = stations.get(turn) ?? [];
      line.push(place);
      stations.set(turn, line);
    }
    return head.at(place, turn);
  } }, lids, mouth);
  const seated = draw.head(trunk.tube, raw);
  return { body, joints, notes, chin, trunk, draw, raw, seated, stations, head };
}

/** Read a sketch meridian by arc length, including the original vertices. */
function meridianOf({ rows }: Parameters<typeof seatHumanHead>[0], column: number) {
  const line = rows.map((row) => row[column]!);
  const along = [0];
  for (let i = 1; i < line.length; ++i)
    along.push(along[i - 1]! + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(line[i]!, line[i - 1]!)));
  const at = (distance: number): AutoMovieVector3Tuple => {
    let i = 0;
    let j = along.length - 1;
    assert.ok(distance > 0 && distance <= along[j]!);
    while (j - i > 1) {
      const middle = (i + j) >>> 1;
      if (along[middle]! < distance) i = middle;
      else j = middle;
    }
    const t = (distance - along[i]!) / (along[j]! - along[i]!);
    return AutoMovieGeometrySolidVector.combine([[1 - t, line[i]!], [t, line[j]!]]);
  };
  return { line, along, at };
}

test.each(["averageWoman", "averageMan", "luiza", "karim", "caio", "oscar", "jun"] as const)(
  "the nape of %s keeps its round through the last neck section",
  (name) => {
    const { body, joints, raw, seated, trunk: { tube } } = drawNeck(name);
    // On an inclined neck the last section reaches the nape above
    // the atlas. Walk by length so a steep profile has the same
    // resolution on the median and on either side.
    const profile = (sketch: typeof raw, column: number) => {
      const { line, along, at } = meridianOf(sketch, column);
      const i = line.findIndex((point) => point[1] >= joints.atlas![1]);
      assert.ok(i > 0);
      const points = Array.from({ length: 15 }, (_, k) => at(along[i]! + 3 * (k - 7)));
      const ways = points.slice(1).map((p, k) => AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(p, points[k]!))!);
      const turns = ways.slice(1).map((w, k) =>
        AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(w, ways[k]!)), AutoMovieGeometrySolidVector.dot(w, ways[k]!)) * 180 / Math.PI);
      return { turns, points };
    };
    // From the median to 30 degrees behind the ear in the 6 degree
    // columns of drawHumanHead. Keep the same 10 mm minimum round
    // over the full rear portion where the tape rises to the skull.
    const faults = [];
    const atlas = tube.frame(tube.reach.to);
    for (let column = 0; column <= 10; ++column) {
      const after = profile(seated, column);
      const peak = Math.max(...after.turns);
      if (!(peak < 17)) faults.push({ column, peak, before: profile(raw, column).turns, after });
    }
    if (faults.length) {
      const { column } = faults.reduce((a, b) => a.peak >= b.peak ? a : b);
      const contacts = raw.rows.flatMap((row, i) => {
        const p = row[column]!;
        if (Math.abs(p[1] - atlas.origin[1]) > 36) return [];
        const place = tube.placeOf(p);
        const distance = AutoMovieGeometrySolidVector.dot(atlas.along, AutoMovieGeometrySolidVector.sub(atlas.origin, p));
        let contact: AutoMovieVector3Tuple | undefined;
        const gap = place === null ? null : tube.over(p, place, (skin) => { contact = skin; });
        return [{ p, distance, gap, contact, seated: seated.rows[i]![column] }];
      });
      assert.fail(JSON.stringify({ atlas: joints.atlas, neck: body.neckCircumference, faults, column, contacts }));
    }
  },
);

/** Angle between the two skin normals along a shared row edge. */
function normalTurn(
  across: AutoMovieVector3Tuple,
  before: AutoMovieVector3Tuple,
  after: AutoMovieVector3Tuple,
): number {
  const first = AutoMovieGeometrySolidVector.cross(across, before);
  const last = AutoMovieGeometrySolidVector.cross(across, after);
  assert.ok(AutoMovieGeometrySolidVector.norm(first) > 0 && AutoMovieGeometrySolidVector.norm(last) > 0);
  return AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(first, last)), AutoMovieGeometrySolidVector.dot(first, last)) * 180 / Math.PI;
}

test("travel across a flat neck section does not turn its normal", () => {
  // Two slopes of a column near the side, on the same plane.
  // The column turns by 25 degrees within that plane. A fold of
  // the section itself, in contrast, must register its full angle.
  const before: AutoMovieVector3Tuple = [0, 3, 1.5];
  const after: AutoMovieVector3Tuple = [0, 2, 2.5];
  assert.equal(normalTurn([0, 0, 1], before, after), 0);
  assert.equal(normalTurn([0, 0, 1], before, [2, 2, 2.5]), 45);
});

test.each(["luiza", "karim", "averageWoman", "averageMan"] as const)(
  "the exposed side of %s has no crease where the head meets the neck section",
  (name) => {
    const { trunk: { tube }, raw, seated, head, stations } = drawNeck(name);
    const { tip, to } = tube.reach;
    assert.ok(tip !== undefined);
    const low = tube.frame(tip);
    const high = tube.frame(to);
    // Follow the exposed meridians between the two end planes, from
    // 42 degrees behind the ear round to its side. Read tangent turns
    // on the sketch before a union or triangulation can affect them.
    const faults = [];
    for (let column = 8; column <= 15; ++column) {
      const { line, along, at } = meridianOf(seated, column);
      let peak = 0;
      let index = 0;
      for (const [i, p] of line.entries()) {
        if (AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, low.origin), low.along) < 2 ||
          AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, high.origin), high.along) > -2) continue;
        // Read the turn of the meridian over 2 mm of arc. Within
        // it, measure the change of surface normal by height on
        // each adjacent strip. A column can also travel along
        // the row without turning the skin at all.
        const row = seated.rows[i]!;
        for (const step of [2, 1]) {
          const before = AutoMovieGeometrySolidVector.sub(p, at(along[i]! - step));
          const after = AutoMovieGeometrySolidVector.sub(at(along[i]! + step), p);
          const span = step === 2 ? step : (before[1] + after[1]) / 2;
          assert.ok(span > 0);
          // A 4 mm minimum round is 15 degrees per millimetre.
          const turn = step === 2
            ? AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(before, after)), AutoMovieGeometrySolidVector.dot(before, after)) * 180 / (span * Math.PI)
            : Math.max(
              normalTurn(AutoMovieGeometrySolidVector.sub(p, row[column - 1]!), before, after),
              normalTurn(AutoMovieGeometrySolidVector.sub(row[column + 1]!, p), before, after),
            ) / span;
          if (turn > peak) [peak, index] = [turn, i];
        }
      }
      if (peak < 15) continue;
      const samples = raw.rows.flatMap((row, i) => {
        if (Math.abs(i - index) > 8) return [];
        const p = row[column]!;
        const place = tube.placeOf(p);
        let contact: AutoMovieVector3Tuple | undefined;
        const gap = place === null ? null : tube.over(p, place, (skin) => { contact = skin; });
        return [{ p, place, gap, contact, seated: line[i] }];
      });
      const turn = -90 + 6 * column;
      const place = stations.get(turn)![index]!;
      const point = head.at(place, turn);
      assert.deepEqual(point, raw.rows[index]![column]);
      // Read one millimetre on either side of the same point on the
      // continuous surface. Retain the sampled transverse chords so
      // only the meridian spacing changes between the two readings.
      const chord = (direction: number) => {
        let near = place;
        let far = stations.get(turn)![index + direction]!;
        while (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(head.at(far, turn), point)) < 1) {
          const next = far + (far - place);
          assert.ok(next > head.tube.reach.from && next < head.tube.reach.to && next !== far);
          far = next;
        }
        for (let i = 0; i < 24; ++i) {
          const mid = (near + far) / 2;
          if (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(head.at(mid, turn), point)) < 1) near = mid;
          else far = mid;
        }
        return AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(head.at(far, turn), point), direction);
      };
      const before = chord(-1);
      const after = chord(1);
      const continuous = [-1, 1].map((side) =>
        2 * normalTurn(AutoMovieGeometrySolidVector.sub(raw.rows[index]![column + side]!, point), before, after) / (before[1] + after[1]));
      faults.push({ column, peak, place, continuous, samples });
    }
    assert.ok(!faults.length, JSON.stringify({ low, high, tip, faults }));
  },
);

test.each(["luiza", "karim", "kojo", "oscar", "jun"] as const)("the seated neck of %s keeps the tape in the same oblique plane", (name) => {
  const { body, joints, notes, chin, trunk, draw, raw, seated } = drawNeck(name);
  const { form, way, tube } = trunk;
  const torso = draw.torso(trunk);
  // At the side-neck landmark the trunk alone supplies the shoulder
  // outline. Check both triangulations of the neck and both end fans.
  const side = ({ rows, start, end }: typeof raw) => {
    const level = body.sideNeckPointHeight;
    const hits: { point: AutoMovieVector3Tuple; a: AutoMovieVector3Tuple; b: AutoMovieVector3Tuple }[] = [];
    const edge = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple) => {
      if ((a[1] > level) === (b[1] > level)) return;
      const point = AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(b, a), (level - a[1]) / (b[1] - a[1])));
      if (!hits.length || point[0] > hits[0]!.point[0]) hits[0] = { point, a, b };
    };
    for (const [i, row] of rows.entries()) for (const [j, a] of row.entries()) {
      const k = (j + 1) % row.length;
      edge(a, row[k]!);
      if (!i && start) edge(a, start);
      if (i === rows.length - 1 && end) edge(a, end);
      if (i > 0) {
        edge(a, rows[i - 1]![j]!);
        edge(a, rows[i - 1]![k]!);
        edge(row[k]!, rows[i - 1]![j]!);
      }
    }
    const hit = hits[0];
    if (!hit) return undefined;
    const place = tube.placeOf(hit.point);
    return { ...hit, place, gap: place === null ? null : tube.over(hit.point, place) };
  };
  const wall = side(torso);
  const hidden = side(seated);
  const own = prepareHumanLimbTube({ ...form, reach: { ...form.reach, tipDepth: 0 } },
    way, [0, 0, 1], body, undefined, undefined, true);
  const tip = tube.reach.tip!;
  const cervicale = form.stations.find((s) => s.level === "cervicale")!.place;
  // Compare the two one-sided tangents at the measured back
  // point before either sketch is sampled or the head is seated.
  const back = own.at(cervicale, -90);
  const incoming = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(back, own.at(cervicale - 1e-6, -90)))!;
  const outgoing = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(own.at(cervicale + 1e-6, -90), back))!;
  const base = tapeHumanNeckBase(own.at, {
    cervicale,
    sideNeck: body.sideNeckPointHeight,
    low: form.stations.find((s) => s.level === "suprasternale")!.place,
    high: tip,
  });
  const notch: AutoMovieVector3Tuple = [0, body.suprasternaleHeight, body.cervicaleForward + humanSuprasternaleForward(body)];
  const point = placeHumanNeckTape(chin, [notch, own.at(tip, 90)], [base.back, base.middle]);
  const limit = leanHumanNeckTape(point, joints.atlas!, body.neckCircumference);
  const low = form.stations.find((s) => s.level === "suprasternale")!.place;
  const full = tapeHumanPlane.over(own, low, tube.reach.to, 0.08);
  const finer = tapeHumanPlane.over(own, low, tube.reach.to, 0.04);
  const trace = (cut: typeof full) => {
    const probes: { degrees: number; length: number | null }[] = [];
    const shortest = squareHumanNeckTape((normal) => {
      const length = cut({ point, normal });
      probes.push({ degrees: AutoMovieGeometryMath.atan2(normal[2], normal[1]) * 180 / Math.PI, length });
      return length;
    }, limit);
    return { probes, shortest };
  };
  const coarse = trace(full);
  const fine = trace(finer);
  for (const flip of [false, true]) {
    const readings: { normal: AutoMovieVector3Tuple; own: number | null; trunk: number; raw: number | null; seated: number | null; joined: number }[] = [];
    type Cut = { normal: AutoMovieVector3Tuple; length: number; points: [number, number][] };
    let best: Cut | undefined;
    let unburied: Cut | undefined;
    const shortest = squareHumanNeckTape((normal) => {
      const front = AutoMovieGeometrySolidVector.cross([1, 0, 0], normal);
      const cut = ({ rows, start, end }: typeof raw): [number, number][] => {
        const points: [number, number][] = [];
        const above = (a: AutoMovieVector3Tuple) => AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(a, point));
        const edge = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple) => {
          const low = above(a);
          const high = above(b);
          if ((low < 0) === (high < 0)) return;
          const p = AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(b, a), low / (low - high)));
          points.push([p[0], AutoMovieGeometrySolidVector.dot(p, front)]);
        };
        rows.forEach((row, i) => row.forEach((a, j) => {
          const k = (j + 1) % row.length;
          edge(a, row[k]!);
          if (i === 0 && start) edge(a, start);
          if (i === rows.length - 1 && end) edge(a, end);
          if (!i) return;
          edge(a, rows[i - 1]![j]!);
          if (flip) edge(a, rows[i - 1]![k]!);
          else edge(row[k]!, rows[i - 1]![j]!);
        }));
        // The tape can pass entirely below a short head root. Its
        // absence needs a separating plane for both caps and all rows.
        if (points.length === 0) {
          assert.ok(rows.every((row) => row.every((p) => above(p) > 0)));
          assert.ok(!start || above(start) > 0);
          assert.ok(!end || above(end) > 0);
        } else assert.ok(points.length >= 3);
        return points;
      };
      const bodyCut = cut(torso);
      assert.ok(bodyCut.length >= 3);
      const rawCut = cut(raw);
      const headCut = cut(seated);
      const joined = tapeHumanPoints([...bodyCut, ...headCut]);
      if (!best || joined < best.length) best = { normal, length: joined, points: headCut };
      const length = tapeHumanPlane(own, { point, normal }, tip, 0.08);
      if (length !== null && (!unburied || length < unburied.length)) unburied = { normal, length, points: headCut };
      readings.push({ normal, own: length,
        trunk: tapeHumanPoints(bodyCut), raw: rawCut.length ? tapeHumanPoints(rawCut) : null,
        seated: headCut.length ? tapeHumanPoints(headCut) : null, joined });
      return joined;
    }, limit);
    assert.ok(shortest !== null);
    assert.ok(readings.some((r) => r.raw !== null), JSON.stringify({ point, flip, readings }));
    assert.ok(readings.some((r) => r.seated !== null), JSON.stringify({ point, flip, readings }));
    const asked = body.neckCircumference;
    const contacts = ({ normal, points }: Cut) => {
      const front = AutoMovieGeometrySolidVector.cross([1, 0, 0], normal);
      // The cut stores absolute coordinates on both tangent axes.
      const origin = AutoMovieGeometrySolidVector.scale(normal, AutoMovieGeometrySolidVector.dot(point, normal));
      // Report where the seated outline supports the tape outside
      // the original unburied neck, with each point's trunk station.
      return Array.from({ length: 13 }, (_, k) => {
        const angle = Math.PI * (k - 6) / 12;
        const dot = ([x, z]: [number, number]) => x * AutoMovieGeometryMath.cos(angle) + z * AutoMovieGeometryMath.sin(angle);
        if (!points.length) return null;
        const [x, z] = points.reduce((left, right) => dot(left) >= dot(right) ? left : right);
        const at = AutoMovieGeometrySolidVector.add(origin, AutoMovieGeometrySolidVector.add([x, 0, 0], AutoMovieGeometrySolidVector.scale(front, z)));
        const place = own.placeOf(at);
        return { angle: 15 * (k - 6), at, place, gap: place === null ? null : own.over(at, place) };
      });
    };
    // At a low chin the oblique tape crosses the plane of the
    // collar. Compare the two supporting arcs on the same rays.
    const support = (normal: AutoMovieVector3Tuple) => {
      const collar = AutoMovieGeometrySolidVector.sub(base.middle, base.back);
      const rise = collar[1] / collar[2];
      return Array.from({ length: 13 }, (_, k) => {
        const turn = 15 * k - 90;
        const offset = (place: number) => AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(own.at(place, turn), point));
        const above = (place: number) => {
          const delta = AutoMovieGeometrySolidVector.sub(own.at(place, turn), base.back);
          return delta[1] - rise * delta[2];
        };
        const cut = (f: (place: number) => number) => {
          if (f(low) > 0 || f(tube.reach.to) < 0) return null;
          const p = AutoMovieGeometryMath.bracketedRoot(f, low, tube.reach.to, 1e-4);
          return { p, at: own.at(p, turn), over: above(p) };
        };
        return { turn, neck: cut(offset), collar: cut(above) };
      });
    };
    // Compare the complete section on each mesh diagonal against
    // the same declared circumference, including the seated head.
    const fits = AutoMovieGeometryTolerance.withinSize(shortest, asked);
    assert.ok(fits, fits ? undefined :
      JSON.stringify({ asked, point, flip, shortest, readings, notes, tip, coarse, fine, base, wall, hidden,
        junction: { back, incoming, outgoing, jump: AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(incoming, outgoing)) },
        support: best && support(best.normal), contacts: best && contacts(best), unburied: unburied && contacts(unburied) }));
  }
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(incoming, outgoing)) < 1e-3, JSON.stringify({ back, incoming, outgoing }));
  // The fitting budget is half of a tailor's 0.5 mm. Halving
  // the spacing cannot spend more than the other half.
  assert.ok(coarse.shortest !== null && fine.shortest !== null &&
    Math.abs(coarse.shortest - fine.shortest) <= 0.25 &&
    Math.abs(fine.shortest - body.neckCircumference) <= 0.5 &&
    base.girth !== null && Math.abs(base.girth - body.neckBaseCircumference) <= 0.5,
  JSON.stringify({ coarse, fine, base, neck: body.neckCircumference, collar: body.neckBaseCircumference, notes }));
  assert.ok(wall && (!hidden || (hidden.point[0] < wall.point[0] && hidden.gap !== null && hidden.gap < 0)),
    JSON.stringify({ wall, hidden, tip, raw: side(raw) }));
});

test.each([12, 24])("Reuse root frames neck endpoints and requested head sites during fitting — one root section and no tip contact for %i columns entirely above the neck", (count) => {
  const ring = (place: number) => Array.from({ length: count }, (_, i) => at(place, -90 + i * 360 / count));
  const head = { detail: 1, rows: [ring(FIRST), ring(5.1)] };
  const reference = seatHumanHead(head, TRUNK, NECK, NECK);
  const frames: number[] = [];
  const seated = seatHumanHead(head, {
    ...TRUNK,
    frame(place) {
      frames.push(place);
      return TRUNK.frame(place);
    },
  }, NECK, NECK);
  assert.deepEqual(seated, reference);
  assert.equal(seated.rows[1], head.rows[1]);
  // One frame for the room and its rays and one for the atlas.
  assert.ok(frames.length <= 2 && !frames.includes(TIP), JSON.stringify(frames));
});

test.each([12, 24])("Reuse root frames neck endpoints and requested head sites during fitting — a clamped root of %i columns reads each available ring only once", (columns) => {
  const root = Array.from({ length: columns }, (_, i) => at(FIRST, -90 + 360 * i / columns));
  const head = { detail: 1, rows: [root] };
  const trunk = { ...TRUNK, reach: { ...TRUNK.reach, from: FIRST } };
  const points = new Set<string>();
  let reads = 0;
  const seated = seatHumanHead(head, {
    ...trunk,
    at(place, turn) {
      points.add([place, turn].join());
      ++reads;
      return at(place, turn);
    },
  }, NECK, NECK);
  assert.deepEqual(seated, seatHumanHead(head, trunk, NECK, NECK));
  assert.ok(points.size > 0);
  assert.equal(reads, points.size);
});
