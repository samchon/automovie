import { AutoMovieGeometryMath, AutoMovieGeometryIllinois, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test, vi } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanChinFloor } from "../face/IHumanChinFloor";
import { floorHumanChin } from "../face/floorHumanChin";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { findHumanNeckSide } from "./findHumanNeckSide";
import { layHumanBust } from "./layHumanBust";
import { layHumanShoulder } from "./layHumanShoulder";
import { layHumanTrunk } from "./layHumanTrunk";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** A calliper reads a tenth of a millimetre. */
const CALLIPER: number = 0.1;
/** The final skin's budget for a length, in millimetres. */
const BUDGET: number = 2;
const TURNS: readonly number[] = [-90, -45, 0, 45, 90];

test("the fitted chest retains a stated projection and fold when the upright tape moves the apex", () => {
  const body = humanBodyAnatomyResolve(F1_PARAMETERS);
  const joints = humanCanonicalJointsOf(F1_PARAMETERS);
  const original = layHumanTrunk(joints, body).tube;
  const first = original.mound!;
  const breastFoldHeight = original.frame(first.place - first.fold).origin[1] + 1;
  const breastProjection = first.height + 1;
  const { tube } = layHumanTrunk(joints, { ...body, breastFoldHeight, breastProjection });
  const { place, fold, direction } = tube.mound!;
  assert.ok(Math.abs(tube.frame(place - fold).origin[1] - breastFoldHeight) < CALLIPER);
  assert.ok(Math.abs(tube.bust!(place, direction) - breastProjection) < CALLIPER);
  assert.equal(tube.bust!(place - fold, direction), 0);
});

test("the rear diagonals of a broad neck narrow from cervicale to the atlas before the head is seated", () => {
  const { params } = HUMAN_TEST_PEOPLE.heavyMan;
  const body = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const floor = floorHumanChin(joints.leftEye!, body, humanHeadAnatomyResolve(params, body));
  const { form, tube } = layHumanTrunk(joints, body, [], undefined, floor);
  const start = form.stations.find(({ level }) => level === "cervicale")!.place;
  const root = joints.neck!;
  const axis = AutoMovieGeometrySolidVector.sub(joints.atlas!, root);
  // A tilted section has a different height on each bearing. Measure
  // from the joint line at the height of the skin, across the fitted
  // section as well as above it. A caliper cannot resolve a smaller roll.
  for (const turn of [-45, -30]) {
    let least = Infinity;
    for (let i = 0; i <= 32; ++i) {
      const [x, y, z] = tube.at(start + (tube.reach.to - start) * i / 32, turn);
      const radius = AutoMovieGeometryMath.hypot(x, z - root[2] - axis[2] * (y - root[1]) / axis[1]);
      assert.ok(radius <= least + CALLIPER, JSON.stringify({ turn, y, radius, least }));
      least = Math.min(least, radius);
    }
  }
});

test.each(["averageWoman", "averageMan", "luiza", "karim"] as const)(
  "the exposed shaft of %s stays round before head sampling and seating",
  (name) => {
    const params = name === "averageMan" || name === "averageWoman"
      ? HUMAN_TEST_PEOPLE[name].params : HUMAN_CAST[name]!.parameters;
    const body = humanBodyAnatomyResolve(params);
    const joints = humanCanonicalJointsOf(params);
    const floor = floorHumanChin(joints.leftEye!, body, humanHeadAnatomyResolve(params, body));
    const { tube } = layHumanTrunk(joints, body, [], undefined, floor);
    const { tip, to } = tube.reach;
    assert.ok(tip !== undefined && tip < to);
    // Follow the actual section bearings between the measured base and
    // the atlas. No head rows, projected rays or seating weights enter.
    const intervals = Math.ceil((to - tip) / 0.001);
    const place = (i: number) => tip + (to - tip) * i / intervals;
    const faults = [];
    // Adjacent strips share their boundary. Keep three meridians so
    // that neither neighbour is redrawn for every normal comparison.
    const line = (turn: number) => Array.from({ length: intervals + 1 }, (_, i) => tube.at(place(i), turn));
    let prior = line(-48);
    let points = line(-42);
    for (let turn = -42; turn <= 6; turn += 6) {
      const nextLine = line(turn + 6);
      // Each strip here faces out along +x. In the yz projection the
      // four corner signs cover both ways of triangulating a cell.
      if (turn > -42) {
        let least = Infinity;
        let cell = 0;
        for (let i = 1; i <= intervals; ++i) {
          const a = prior[i - 1]!;
          const b = prior[i]!;
          const c = points[i]!;
          const d = points[i - 1]!;
          const up = AutoMovieGeometrySolidVector.sub(b, a);
          const next = AutoMovieGeometrySolidVector.sub(c, d);
          const lower = AutoMovieGeometrySolidVector.sub(d, a);
          const upper = AutoMovieGeometrySolidVector.sub(c, b);
          const sign = Math.min(
            AutoMovieGeometrySolidVector.cross(up, lower)[0], AutoMovieGeometrySolidVector.cross(up, upper)[0],
            AutoMovieGeometrySolidVector.cross(next, lower)[0], AutoMovieGeometrySolidVector.cross(next, upper)[0],
          );
          if (sign < least) {
            least = sign;
            cell = i;
          }
        }
        if (!(least > 0)) faults.push({ turn, least, place: place(cell) });
      }
      const arc = [0];
      for (let i = 1; i <= intervals; ++i)
        arc.push(arc[i - 1]! + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(points[i]!, points[i - 1]!)));
      let start = 0;
      let end = 1;
      const at = (i: number, distance: number) => {
        const part = (distance - arc[i]!) / (arc[i + 1]! - arc[i]!);
        return AutoMovieGeometrySolidVector.combine([[1 - part, points[i]!], [part, points[i + 1]!]]);
      };
      let peak = 0;
      let where = 0;
      let samples = 0;
      for (let i = 1; i < intervals; ++i) {
        const d = arc[i]!;
        if (d < 2 || d > arc[intervals]! - 2) continue;
        while (arc[start + 1]! < d - 1) ++start;
        while (arc[end + 1]! < d + 1) ++end;
        const p = points[i]!;
        const before = AutoMovieGeometrySolidVector.sub(p, at(start, d - 1));
        const after = AutoMovieGeometrySolidVector.sub(at(end, d + 1), p);
        const rise = (before[1] + after[1]) / 2;
        assert.ok(rise > 0);
        for (const side of [prior, nextLine]) {
          const across = AutoMovieGeometrySolidVector.sub(p, side[i]!);
          const a = AutoMovieGeometrySolidVector.cross(across, before);
          const b = AutoMovieGeometrySolidVector.cross(across, after);
          assert.ok(AutoMovieGeometrySolidVector.norm(a) > 0 && AutoMovieGeometrySolidVector.norm(b) > 0);
          const change = AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(a, b)), AutoMovieGeometrySolidVector.dot(a, b)) * 180 / (Math.PI * rise);
          if (change > peak) {
            peak = change;
            where = place(i);
          }
        }
        ++samples;
      }
      assert.ok(samples > 0);
      // Keep the same 4 mm minimum round as the exposed head strips.
      if (peak >= 15) faults.push({ turn, peak, where, point: tube.at(where, turn) });
      prior = points;
      points = nextLine;
    }
    assert.deepEqual(faults, []);
  },
);

test("Keep measurable chest trials ahead of missing requested measurements", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageMan;
  const body = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const first = layHumanTrunk(joints, { ...body, sideNeckToBustPoint: undefined });
  const initial = layHumanBust(HUMAN_TRUNK_FORM, first.way, first, { ...body, sideNeckToBustPoint: 1 })!;
  assert.ok(initial);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  let readings = 0;
  // The male chest fit has no width input. Its upright tape sees one
  // reachable width followed by one wider than the whole chest.
  const kept = layHumanTrunk(joints, {
    ...body, sideNeckToBustPoint: initial.drawn - 2,
    get bustPointWidth() {
      return ++readings === 1 ? body.bustPointWidth : 2000;
    },
  }, notes);
  assert.equal(readings, 2);
  assert.equal(kept.bust?.turn, initial.turn);
  assert.deepEqual(kept.tube.rest, first.tube.rest);
  assert.equal(notes.filter(({ detail }) => detail.includes("No sideNeckToBustPoint tape")).length, 1);
  assert.equal(notes.filter(({ detail }) => detail.startsWith("sideNeckToBustPoint at")).length, 1);
});
/**
 * Own limit: a median that turns by more degrees within this way, in millimetres, shows as a level line in the shading. The curve of
 * `layHumanBack` turns by nine at most, and one of twelve showed.
 */
const EDGE: { readonly way: number; readonly turn: number } = { way: 35, turn: 10 };

/** The average people, the widest neck base on a heavy trunk, and the narrowest on a slight one. */
const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ["averageWoman", HUMAN_TEST_PEOPLE.averageWoman.params],
  ["averageMan", HUMAN_TEST_PEOPLE.averageMan.params],
  ["heavyMan", HUMAN_TEST_PEOPLE.heavyMan.params],
  ["largeMan", HUMAN_TEST_PEOPLE.largeMan.params],
  ["child", HUMAN_TEST_PEOPLE.child.params],
  ["eli", HUMAN_CAST.eli!.parameters],
];

/** Greatest distance of two skins at the same places and turns. */
function apart(a: IHumanLimbTube["at"], b: IHumanLimbTube["at"], from: number, to: number) {
  let [off, worst]: [number, number] = [0, from];
  let first: string | undefined;
  let difference: string | undefined;
  for (let place: number = from; place <= to; place += 0.05) for (const turn of TURNS) {
    const [p, q]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [a(place, turn), b(place, turn)];
    const one: number = Math.max(...p.map((value, k) => Math.abs(value - q[k]!)));
    if (one > off) {
      [off, worst] = [one, place];
      difference = `place ${place}, ${turn} degrees, [${p}] to [${q}]`;
      first ??= difference;
    }
  }
  return { off, place: worst, first, difference };
}

/** Points at which the sides of a face, or one line, pass a level of an axis. */
const cut = (corners: readonly AutoMovieVector3Tuple[], axis: 0 | 1, level: number): AutoMovieVector3Tuple[] =>
  corners.slice(corners.length > 2 ? 0 : 1).flatMap((b, i) => {
    const a: AutoMovieVector3Tuple = corners[corners.length > 2 ? (i + corners.length - 1) % corners.length : i]!;
    if ((a[axis] < level) === (b[axis] < level)) return [];
    const share: number = (level - a[axis]) / (b[axis] - a[axis]);
    return [[a[0] + share * (b[0] - a[0]), a[1] + share * (b[1] - a[1]), a[2] + share * (b[2] - a[2])]];
  });

/** Closed rows of a skin, from place to place and every fifth degree. */
function rowsOf({ at }: IHumanLimbTube, from: number, to: number): AutoMovieVector3Tuple[][] {
  return Array.from({ length: 41 }, (_, i) => from + (to - from) * i / 40).map((place) => Array.from({ length: 73 }, (_, k) => at(place, 5 * k)));
}

/** Places at which a course over the trunk turns by more than the final skin's budget for a length. */
function turnsOf(from: number, to: number, read: (place: number) => number): number[] {
  const turns: number[] = [];
  let [way, extreme, at]: [number, number, number] = [0, read(from), from];
  for (let i: number = 1; i <= 80; ++i) {
    const place: number = from + (to - from) * i / 80;
    const value: number = read(place);
    if (way * (value - extreme) > 0) [extreme, at] = [value, place];
    else if (Math.abs(value - extreme) > BUDGET) {
      if (way) turns.push(at);
      [way, extreme, at] = [Math.sign(value - extreme), value, place];
    }
  }
  return turns;
}

// A pair of radial maxima need not be two forward supports. Read the
// interior of each section as well as its convex tape, after the final
// fit and again between the actual rows sent to the loft.
test.each([[8, 6], [14, 6], [8, 28], [14, 28]] as const)(
  "the fitted abdominal wall with muscle %s and cover %s retains the measured waist",
  (rectusAbdominisThickness, abdominalSubcutaneousFatThickness) => {
    const params: IAutoMovieHumanParameters = {
      ...F1_PARAMETERS,
      body: { ...F1_PARAMETERS.body, anatomy: {
        ...F1_PARAMETERS.body.anatomy, rectusAbdominisThickness, abdominalSubcutaneousFatThickness,
      } },
    };
    const body = humanBodyAnatomyResolve(params);
    const joints = humanCanonicalJointsOf(params);
    const floor = floorHumanChin(joints.leftEye!, body, humanHeadAnatomyResolve(params, body));
    const trunk = layHumanTrunk(joints, body, [], undefined, floor);
    const { tube, form } = trunk;
    const { rows } = prepareHumanBodyDrawing(body).torso(trunk);
    const { rectusLower, rectus, rectusUpper } = form.swellings;
    const waist = form.stations.find((s) => s.section === "waist")!.place;
    const read = (place: number) => {
      const height = tube.at(place, 90)[1];
      const own = Array.from({ length: 360 }, (_, i) => tube.at(place, i));
      const sketch = rows.slice(1).flatMap((row, j) => row.flatMap((point, k) =>
        cut([rows[j]![k]!, point], 1, height)));
      const measure = (points: AutoMovieVector3Tuple[]) => {
        const x = points.map((p) => p[0]);
        const z = points.map((p) => p[2]);
        const front = (across: number) => Math.max(...cut(points, 0, across).map((p) => p[2]));
        const width = Math.max(...x) - Math.min(...x);
        const depth = Math.max(...z) - Math.min(...z);
        const tape = tapeHumanPoints(points.map((p) => [p[0], p[2]]));
        const centre = front(0);
        const supports = [-1, 1].map((sign) => {
          const side = points.filter((p) => sign * p[0] > 0);
          return side.reduce((a, b) => a[2] > b[2] ? a : b);
        });
        const [left, right] = [supports[0]!, supports[1]!];
        const chord = left[2] + (right[2] - left[2]) * -left[0] / (right[0] - left[0]);
        const beside = [rectus!.direction, 180 - rectus!.direction].map((turn) => front(tube.at(place, turn)[0]));
        const hollow = chord - centre;
        // Each half of a closed tape spans the two supports. Every
        // interior sample and its chord stay inside the same callipers.
        assert.ok(width > 0 && depth > 0 && tape >= 2 * Math.max(width, depth));
        assert.ok(Math.abs(hollow) <= depth);
        for (const value of [centre, ...beside])
          assert.ok(value >= Math.min(...z) && value <= Math.max(...z));
        return { width, depth, tape, centre, hollow, beside, contacts: [left[0], right[0]] };
      };
      return { height, skin: measure(own), sketch: measure(sketch) };
    };
    const levels = [
      form.hip!.highHip, rectusLower!.place, rectus!.place,
      (rectus!.place + rectusUpper!.place) / 2, rectusUpper!.place,
      form.stations.find((s) => s.girth.underbustCircumference === 1)!.place, form.breast!.place,
    ].map(read);
    const level = read(waist);
    const slopes = [0.01, 0.005].map((step) => {
      const low = read(waist - step);
      const high = read(waist + step);
      return [low, high].map((other) =>
        (other.skin.centre - level.skin.centre) / (other.height - level.height));
    });
    const profile = JSON.stringify({ level, levels, slopes }, (_key, value) =>
      typeof value === "number" ? Number(value.toFixed(4)) : value);
    for (const one of [level.skin, level.sketch]) {
      assert.ok(Math.abs(one.width - body.waistBreadth) <= BUDGET, profile);
      assert.ok(Math.abs(one.depth - body.waistDepth) <= BUDGET, profile);
      assert.ok(Math.abs(one.tape - body.waistCircumference) <= BUDGET, profile);
    }
    for (const { skin, sketch } of levels) {
      assert.ok(Math.abs(skin.centre - sketch.centre) <= BUDGET, profile);
      for (let i = 0; i < 2; ++i)
        assert.ok(Math.abs(skin.beside[i]! - sketch.beside[i]!) <= BUDGET, profile);
    }
  },
);

// Read the section and its actual drawing independently. A bright or
// dark horizontal edge alone cannot locate the foremost skin.
test.each([
  ["imani", HUMAN_CAST.imani!.parameters],
  ["averageWoman", HUMAN_TEST_PEOPLE.averageWoman.params],
] as const)("the fitted and drawn chest of %s keep the foremost skin through the fold", (_, params) => {
  const body = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const floor = floorHumanChin(joints.leftEye!, body, humanHeadAnatomyResolve(params, body));
  const trunk = layHumanTrunk(joints, body, [], undefined, floor);
  const { tube, form } = trunk;
  const { place, fold } = form.breast!;
  // A guide for the back alone carries a copy of the next girth, without measuring it.
  const ribs = form.stations.find((s) => !s.alone && s.girth.underbustCircumference === 1)!;
  assert.equal(place - fold, ribs.place);
  const torso = prepareHumanBodyDrawing(body).torso(trunk);
  const { rows } = torso;
  const draped = torso.profile!.at;
  const read = (points: readonly AutoMovieVector3Tuple[]) => {
    const median = Math.max(...points.filter(([x]) => Math.abs(x) < 1e-6).map((p) => p[2]));
    const peak = (sign: number) => points.filter(([x]) => sign * x >= -1e-6)
      .reduce((a, b) => a[2] >= b[2] ? a : b);
    const left = peak(1);
    const right = peak(-1);
    return { median, front: Math.max(left[2], right[2]), width: left[0] - right[0] };
  };
  // Sample the draped continuous surface densely along meridians so overhanging lower-pole folds slice at exact height.
  const denseStations = Array.from({ length: 65 }, (__, s) => place - fold * 2 + fold * 2 * s / 64);
  const denseRows = denseStations.map((station) =>
    Array.from({ length: 361 }, (___, j) => draped(station, j / 2)));
  // Follow the whole lower pole and continue equally far onto the ribs.
  const levels = Array.from({ length: 17 }, (__, i) => {
    const at = place - fold * i / 8;
    const height = tube.at(at, 90)[1];
    const raw = i === 0 || i >= 8
      ? read(Array.from({ length: 721 }, (___, j) => tube.at(at, j / 4)))
      : read(denseRows.slice(1).flatMap((row, j) => row.flatMap((point, k) =>
          cut([denseRows[j]![k]!, point], 1, height))));
    const drawn = read(rows.slice(1).flatMap((row, j) => row.flatMap((point, k) =>
      cut([rows[j]![k]!, point], 1, height))));
    return { height, raw, drawn };
  });
  const profile = JSON.stringify(levels, (_key, value) =>
    typeof value === "number" ? Number(value.toFixed(2)) : value);
  const { raw, drawn } = levels[0]!;
  for (const peak of [raw, drawn]) {
    assert.ok(peak.front > peak.median, profile);
    assert.ok(Math.abs(peak.width - body.bustPointWidth) <= BUDGET, profile);
  }
  for (let angle = 0; angle <= 90; angle += 0.5) {
    const [x, , z] = tube.at(place, angle);
    if (x < raw.width / 2) assert.ok(z >= raw.median - BUDGET, `${angle}: ${z} below ${raw.median}`);
  }
  for (const level of levels) {
    assert.ok(Math.abs(level.drawn.front - level.raw.front) <= BUDGET, profile);
    assert.ok(Math.abs(level.drawn.median - level.raw.median) <= BUDGET, profile);
  }
});

// No tape of 1,220 mm goes round this breadth and depth together with the breasts. The answer to such measures is the tape, and a notice of both.
test("a chest box too large for its tape yields its breadth and depth and tells both", (): void => {
  const { imani } = HUMAN_CAST;
  const params: IAutoMovieHumanParameters = { ...imani!.parameters, body: { ...imani!.parameters.body, anatomy: {
    ...imani!.parameters.body.anatomy, chestBreadth: 395, chestDepth: 368,
  } } };
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const { tube, form } = layHumanTrunk(humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params), notes);
  const told: string[] = notes.map(({ detail }) => detail.split(" ")[0]!);
  assert.ok(told.includes("chestBreadth") && told.includes("chestDepth"), notes.map(({ detail }) => detail).join("\n"));
  assert.ok(!told.includes("chestCircumference"));
  const { place } = form.breast!;
  const tape: number = tapeHumanPoints(Array.from({ length: 720 }, (_, i) => tube.at(place, i / 2)).map(([x, , z]) => [x, z]));
  assert.ok(Math.abs(tape - 1220) <= BUDGET, `${tape}`);
});

// The net of the skin is cut on one person and carried to the next by the places and directions of the trunk.
describe.each([
  ["averageWoman", HUMAN_TEST_PEOPLE.averageWoman.params], ["hana", HUMAN_CAST.hana!.parameters], ["F1", F1_PARAMETERS],
  ["averageMan", HUMAN_TEST_PEOPLE.averageMan.params], ["heavyMan", HUMAN_TEST_PEOPLE.heavyMan.params],
  ["caio", HUMAN_CAST.caio!.parameters],
] as const)("layHumanTrunk before the neck of %s", (_, params): void => {
  test("turns no face over from the notch up to the end of the throat", (): void => {
    const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
    const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
    const floor: IHumanChinFloor = floorHumanChin(joints.leftEye!, body, humanHeadAnatomyResolve(params));
    const { tube, form } = layHumanTrunk(joints, body, [], undefined, floor);
    const low: number = form.stations.find(({ level }) => level === "suprasternale")!.place;
    const rows: AutoMovieVector3Tuple[][] = rowsOf(tube, low, form.reach.tip!);
    const turned: string[] = rows.slice(1).flatMap((far, i) => far.slice(1).flatMap((next, k) => {
      const [a, b, c]: AutoMovieVector3Tuple[] = [rows[i]![k]!, rows[i]![k + 1]!, far[k]!];
      // Upwards by onwards from the left side to the front is outwards.
      const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(c!, a!), AutoMovieGeometrySolidVector.sub(next, c!));
      const inside: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(rows[i]![(k + 36) % 72]!, far[(k + 36) % 72]!), 0.5);
      return AutoMovieGeometrySolidVector.dot(out, AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(a!, b!), 0.5), inside)) > 0 ? [] : [`${5 * k} degrees at ${a!.map((one) => one.toFixed(1)).join(", ")}`];
    }));
    assert.deepEqual(turned, [], `${turned.length} faces, stations at ${form.stations.map(({ place }) => place.toFixed(3)).join(", ")}`);
  });
});

/** Fits of the whole trunk, their rounds and the chests they tried, as counted on 2026-12-28. */
const EFFORT: Readonly<Record<string, NonNullable<IHumanTrunk["effort"]>>> = {
  averageWoman: { fits: 2, rounds: 14, trials: 279 }, averageMan: { fits: 2, rounds: 21, trials: 0 },
  heavyMan: { fits: 3, rounds: 33, trials: 0 }, largeMan: { fits: 4, rounds: 39, trials: 0 },
  child: { fits: 2, rounds: 18, trials: 421 }, eli: { fits: 2, rounds: 22, trials: 0 },
  hana: { fits: 4, rounds: 36, trials: 779 }, imani: { fits: 3, rounds: 38, trials: 666 }, F1: { fits: 6, rounds: 55, trials: 1373 },
  amara: { fits: 2, rounds: 16, trials: 322 }, yuna: { fits: 2, rounds: 16, trials: 396 },
  reva: { fits: 2, rounds: 14, trials: 331 }, keiko: { fits: 2, rounds: 20, trials: 555 },
};

// Square ribs without breasts also fill a tape, and a search that rests there misses the bust points or takes sixty rounds. Seen on the
// skin, the foremost points of the ribs then lie elsewhere than those of the breasts.
test.each(["amara", "yuna", "reva", "keiko"])("the ribs of %s leave their breasts the bust points", (name): void => {
  const params: IAutoMovieHumanParameters = HUMAN_CAST[name]!.parameters;
  const body = humanBodyAnatomyResolve(params);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const { tube, form, effort } = layHumanTrunk(humanCanonicalJointsOf(params), body, notes);
  assert.deepEqual(notes.filter(({ detail }) => /^(?:chest|bust|sideNeckToBustPoint)/.test(detail)), []);
  const front: AutoMovieVector3Tuple[] = Array.from({ length: 361 }, (_, i) => tube.at(form.breast!.place, i / 4));
  const foremost: AutoMovieVector3Tuple = front.reduce((far, one) => (one[2] > far[2] ? one : far));
  assert.ok(Math.abs(2 * foremost[0] - body.bustPointWidth) <= BUDGET, `${2 * foremost[0]} for ${body.bustPointWidth}`);
  // The median lies between two breasts and not on the ribs before them.
  assert.ok(foremost[2] - front.at(-1)![2] > 10, `${foremost[2]} before ${front.at(-1)![2]}`);
  tellEffort(name, effort!);
});

// A later start that falls into another hollow is given up at once, and ribs that no start meets are not fitted twice.
test.each(["F1", "hana", "imani"])("the trunk of %s comes to rest in few fits, rounds and chests", (name): void => {
  const parameters: IAutoMovieHumanParameters = name === "F1" ? F1_PARAMETERS : HUMAN_CAST[name]!.parameters;
  const body = humanBodyAnatomyResolve(parameters);
  const { effort, tube, form } = layHumanTrunk(humanCanonicalJointsOf(parameters), body);
  tellEffort(name, effort!);
  // A quick fit with the right tape can still put the widest part of
  // the ribs ahead of the bust points. Read both from the fitted skin.
  const ring = Array.from({ length: 1440 }, (_, i) => tube.at(form.breast!.place, i / 4));
  const far = ring.reduce((a, b) => a[2] >= b[2] ? a : b);
  const tape = tapeHumanPoints(ring.map(([x, , z]) => [x, z]));
  assert.ok(Math.abs(2 * Math.abs(far[0]) - body.bustPointWidth) <= BUDGET, `${far} for ${body.bustPointWidth}`);
  assert.ok(Math.abs(tape - body.chestCircumference) <= BUDGET, `${tape} for ${body.chestCircumference}`);
  assert.ok(tube.rest!.missed <= 1, String(tube.rest!.missed));
});

// No measure tells how far the back stands at the high hip. Laid by the front's own share, a long tape there stood out behind the buttocks.
test.each((["averageWoman", "averageMan", "heavyMan", "child"] as const).flatMap((name) => [0.95, 1, 1.05].map((share) => [name, share] as const)))(
  "the back of %s goes in from the seat to the waist with a high hip of %s times its own", (name, share): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const own: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
    const body: IAutoMovieHumanBodyMeasures = { ...own, highHipCircumference: share * (own.highHipCircumference ?? 0.45 * own.hipCircumference + 0.55 * own.waistCircumference) };
    const { tube, form } = layHumanTrunk(humanCanonicalJointsOf(params), body);
    const { seat, waist } = form.hip!;
    const outline = (place: number): number => Math.min(...Array.from({ length: 19 }, (_, i) => tube.at(place, -90 + 5 * i)[2]));
    const course: string = Array.from({ length: 13 }, (_, i) => outline(seat + (waist - seat) * i / 12).toFixed(1)).join(", ");
    assert.deepEqual(turnsOf(seat, waist, outline), [], course);
    assert.ok(outline(waist) > outline(seat), course);
  });

/** Another form may take a quarter more. Before 2026-12-28 every fit of the average woman went on to its sixtieth round. */
function tellEffort(name: string, effort: NonNullable<IHumanTrunk["effort"]>): void {
  const counted = EFFORT[name]!;
  for (const key of ["fits", "rounds", "trials"] as const)
    assert.ok(effort[key] <= 1.25 * counted[key], `${JSON.stringify(effort)} for ${JSON.stringify(counted)}`);
}

describe.each(PEOPLE)("layHumanTrunk of %s", (name, params): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
  let backReads = 0;
  let depthReads = 0;
  const counted = name === "averageMan" ? {
    ...body,
    get backNeckToWaist() {
      ++backReads;
      return body.backNeckToWaist;
    },
  } : body;
  let laid: { readonly trunk: IHumanTrunk; readonly whole: IHumanLimbTube; readonly notes: readonly IAutoMovieConstructionDiagnostic[] } | undefined;
  const fit = ({ way }: IHumanTrunk, form: IHumanLimbForm): IHumanLimbTube =>
    prepareHumanLimbTube(form, way, [0, 0, 1], body, undefined, undefined, true);
  const lay = (): NonNullable<typeof laid> => {
    if (!laid) {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const trunk = layHumanTrunk(joints, counted, notes);
      // Observe first use before another test can ask for the same arm.
      if (counted !== body) {
        const side = vi.spyOn(trunk.tube, "at");
        try {
          const depths = trunk.form.shoulder!.depths!;
          depthReads = side.mock.calls.length;
          for (const count of [2, 4]) for (let i = 0; i < count; ++i) assert.equal(trunk.form.shoulder!.depths, depths);
          assert.equal(side.mock.calls.length, depthReads);
        } finally {
          side.mockRestore();
        }
      }
      let whole: IHumanLimbTube | undefined;
      laid = {
        trunk, notes,
        get whole() {
          whole ??= fit(trunk, trunk.form);
          return whole;
        },
      };
    }
    return laid;
  };

  let shoulder: { readonly way: readonly AutoMovieVector3Tuple[]; readonly tube: IHumanLimbTube } | undefined;
  afterAll((): void => {
    laid = undefined;
    shoulder = undefined;
  });
  const layArm = (): NonNullable<typeof shoulder> => {
    if (shoulder) return shoulder;
    const way: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map((name) => joints[name]!);
    const form = layHumanShoulder(HUMAN_ARM_FORM, way, body, lay().trunk.form.shoulder);
    shoulder = { way, tube: prepareHumanLimbTube(form, way, [0, 0, 1], body, undefined, undefined, true) };
    return shoulder;
  };

  if (name === "averageMan") test("solves the back arc once per trunk across neck laying and trunk guidance", () => {
    const { trunk } = lay();
    assert.ok(trunk.tube.at(2, -90)[2] < 0);
    assert.equal(backReads, 1);
    assert.ok(depthReads > 0 && depthReads <= trunk.form.stations.length, String(depthReads));
    const ridge = trunk.form.stations.find(({ level, also }) => level === "sideNeck" || also === "sideNeck")!;
    assert.equal(trunk.form.shoulder!.depths!.at(-1)![1], trunk.neck.at(ridge.place - trunk.way.length + 2, 0)[2]);
  });

  // Tapes a calliper apart are told. The girth under the breasts was off by some millimetres when its rib swung.
  test("has the tape under the breasts", (): void => {
    const { notes } = lay();
    assert.deepEqual(notes.filter(({ detail }) => detail.includes("underbust")), []);
  });

  test("comes to rest in few fits, rounds and chests", (): void => {
    tellEffort(name, lay().trunk.effort!);
  });

  test("gives the head the same neck as the trunk", (): void => {
    const { trunk: { neck, way }, whole } = lay();
    const joint: number = way.length - 2;
    const { off, place, first, difference } = apart(neck.at, (at, turn) => whole.at(joint + at, turn), 0, 1);
    assert.ok(off <= CALLIPER, `${off.toFixed(3)} mm at ${place.toFixed(2)}, first ${first}, worst ${difference}`);
  });

  test("lies level where the tapes and calipers of the waist and the bust are taken", (): void => {
    const { trunk: { form }, whole } = lay();
    const places: number[] = [...form.stations.flatMap(({ place, section }) => (section === "waist" || section === "chest" ? [place] : [])), form.breast!.place];
    const off: string[] = places.flatMap((place) => {
      const heights: number[] = TURNS.map((turn) => whole.at(place, turn)[1]);
      const lean: number = Math.max(...heights) - Math.min(...heights);
      return lean > CALLIPER ? [`${lean.toFixed(1)} mm at ${place.toFixed(2)}`] : [];
    });
    assert.deepEqual(off, []);
  });

  test("runs the back from the waist to cervicale in one arc", (): void => {
    const { trunk: { form }, whole } = lay();
    const [waist, cervicale]: [number, number] = [form.stations.find(({ section }) => section === "waist")!.place, form.stations.find(({ level }) => level === "cervicale")!.place];
    // Seen from the side, the outline is the outermost point beside the groove of the spine.
    const courses: Readonly<Record<string, (place: number) => number>> = {
      median: (place) => whole.at(place, -90)[2],
      outline: (place) => Math.min(...Array.from({ length: 13 }, (__, i) => whole.at(place, -90 + 5 * i)[2])),
    };
    const found: string[] = Object.entries(courses).flatMap(([name, read]) => {
      const turns: number[] = turnsOf(waist, cervicale, read);
      return turns.length <= 1 ? [] : [`${name} turns at ${turns.map((place) => `${place.toFixed(2)}: ${read(place).toFixed(1)}`).join(", ")}`];
    });
    assert.deepEqual(found, []);
  });

  test("turns its median nowhere in an edge between the waist and the shoulders", (): void => {
    const { trunk: { form }, whole } = lay();
    const [waist, notch]: [number, number] = [form.stations.find(({ section }) => section === "waist")!.place, form.stations.find(({ level }) => level === "suprasternale")!.place];
    // The breasts of a woman hang over the front in a fold.
    const edges: string[] = (body.sex === "female" ? [-90] : [-90, 90]).flatMap((turn) => {
      const course: AutoMovieVector3Tuple[] = Array.from({ length: 201 }, (__, i) => whole.at(waist + (notch - waist) * i / 200, turn));
      const leanAt = (height: number) => {
        const next: number = course.findIndex(([, y]) => y >= height);
        const [[, low, near], [, high, far]] = [course[next - 1]!, course[next]!];
        return { next, degrees: AutoMovieGeometryMath.atan2(far - near, high - low) * 180 / Math.PI };
      };
      const [from, to]: [number, number] = [course[2]![1], course.at(-3)![1] - EDGE.way];
      return Array.from({ length: Math.floor((to - from) / 5) + 1 }, (__, i) => from + 5 * i).flatMap((height) => {
        const end = leanAt(height + EDGE.way);
        const start = leanAt(height);
        const turned: number = Math.abs(end.degrees - start.degrees);
        const chord = ({ next, degrees }: ReturnType<typeof leanAt>) =>
          `${degrees} degrees at ${next - 1} [${course[next - 1]}] to ${next} [${course[next]}]`;
        return turned > EDGE.turn ? [`${turn} by ${turned.toFixed(1)} degrees over ${height.toFixed(0)}, ${chord(start)} and ${chord(end)}`] : [];
      });
    });
    assert.deepEqual(edges, []);
  });

  test("has no shelf on its back behind the hanging shoulder", (): void => {
    const { trunk: { form }, whole } = lay();
    const { tube: arm } = layArm();
    const waist: number = form.stations.find(({ section }) => section === "waist")!.place;
    const beside: number = 0.8 * body.biacromialBreadth / 2;
    // Lowering the arm turns it about an axis from the back to the front, so its skin keeps its distance behind the shoulder.
    const skins: readonly AutoMovieVector3Tuple[][][] = [rowsOf(whole, waist, whole.reach.tip!), rowsOf(arm, arm.reach.root, 2)];
    /** The hindmost skin of the trunk and the arm at a height, that far beside the median. */
    const back = (height: number): number => Math.min(...skins.flatMap((rows) => rows.slice(1).flatMap((row, i) => row.slice(1).flatMap((far, k) => {
      const [low, next, near]: AutoMovieVector3Tuple[] = [rows[i]![k]!, rows[i]![k + 1]!, row[k]!];
      return [[low!, next!, far], [low!, far, near!]].flatMap((face) => {
        const [one, other]: AutoMovieVector3Tuple[] = cut(face, 1, height);
        return one && other ? cut([one, other], 0, beside).map(([, , z]) => z) : [];
      });
    }))));
    // The back runs down from the shoulder over the shoulder blade, so the skin at the notch does not stand out behind that lower down. The level
    // lies 60 mm lower on the average woman and at the same share of the stature on everybody.
    const [upper, lower]: number[] = [0, 60 / 1629].map((down) => back(body.suprasternaleHeight - down * body.stature));
    assert.ok(upper! >= lower! - 10, `${upper!.toFixed(1)} over ${lower!.toFixed(1)} at ${beside.toFixed(1)} from the median`);
  });

  test("has its shoulder on the stated acromion, where the arm goes on", (): void => {
    const { whole, trunk: { form, tube } } = lay();
    const depths = form.shoulder?.depths;
    assert.ok(depths && depths.length >= 2);
    const sidePoint = form.stations.find(({ level, also }) => level === "sideNeck" || also === "sideNeck")!;
    // The arm reads the skin that the trunk has, and not one that is fitted once more.
    assert.equal(depths.at(-1)![1], tube.at(sidePoint.place, 0)[2]);
    for (let i = 1; i < depths.length; ++i) assert.ok(depths[i - 1]![0] < depths[i]![0]);
    const { biacromialBreadth, acromialHeight, sideNeckPointHeight } = body;
    // The skin lies over the bone at the stated breadth. Above it the shoulder has fallen from the neck in one line.
    const side = (height: number): number => {
      const place: number = AutoMovieGeometryIllinois.root((at) => whole.at(at, 0)[1] - height, 2, whole.reach.tip!, 1e-6, 60)!;
      return Math.max(...Array.from({ length: 19 }, (__, i) => whole.at(place, 45 - 5 * i)[0]));
    };
    const [edge, middle, neck]: number[] = [0, 0.5, 1].map((share) => side(acromialHeight + share * (sideNeckPointHeight - acromialHeight)));
    assert.ok(Math.abs(edge! - biacromialBreadth / 2) <= BUDGET, `${edge} for ${biacromialBreadth / 2}`);
    assert.ok(edge! > middle! && middle! > neck!, `${edge}, ${middle}, ${neck}`);
  });

  test("has its bust point as far from the side neck point as the tape over the skin says", (): void => {
    const { trunk: { form }, whole } = lay();
    const [waist, chest, notch]: number[] = [
      form.stations.find(({ section }) => section === "waist")!, form.stations.find(({ section }) => section === "chest")!, form.stations.find(({ level }) => level === "suprasternale")!,
    ].map(({ place }) => place);
    const bust: number = body.sex === "female" ? form.breast!.place : chest!;
    const turn: number = AutoMovieGeometryIllinois.root((one) => whole.at(bust, one)[0] - body.bustPointWidth / 2, 0, 90, 1e-3, 40)!;
    const [x, y, z]: AutoMovieVector3Tuple = whole.at(bust, turn);
    const [side, up, before]: AutoMovieVector3Tuple = findHumanNeckSide(whole.at, { sideNeck: body.sideNeckPointHeight, low: notch!, high: whole.reach.tip! }, [0, 0, 0]);
    const [way, down]: [number, number] = [AutoMovieGeometryMath.hypot(x - side, z - before), y - up];
    // Seen in the upright plane through both points, as `findHumanBustLevel` lays the tape: out of it, along it and up.
    const flat: AutoMovieVector3Tuple[][] = rowsOf(whole, bust - 0.1, whole.reach.tip!).map((row) => row.map(([px, py, pz]) =>
      [((px - side) * (z - before) - (pz - before) * (x - side)) / way, ((px - side) * (x - side) + (pz - before) * (z - before)) / way, py - up]));
    const met: (readonly [number, number])[] = flat.slice(1).flatMap((row, i) => row.slice(1).flatMap((__, k) =>
      cut([flat[i]![k]!, flat[i]![k + 1]!, row[k + 1]!, row[k]!], 0, 0).map(([, along, height]) => [along, height] as const)))
      .filter(([along, height]) => height < 0 && height > down && along * down < way * height);
    const tape: number = tapeHumanPoints([[0, 0], [way, down], ...met]) - AutoMovieGeometryMath.hypot(way, down);
    // A breast whose base would reach the waist or the notch goes no farther.
    const free: boolean = bust - waist! > form.breast!.fold + 0.01 && notch! - bust > form.breast!.upper + 0.01;
    assert.ok(!free || Math.abs(tape - body.sideNeckToBustPoint) <= BUDGET, `${tape} for ${body.sideNeckToBustPoint} at ${bust.toFixed(2)}`);
  });

  test("bends at cervicale once, from the back into the nape", (): void => {
    const { trunk: { form }, whole } = lay();
    const cervicale: number = form.stations.find(({ level }) => level === "cervicale")!.place;
    const slopes: number[] = Array.from({ length: Math.floor((form.reach.tip! - cervicale) / 0.05) + 1 }, (__, i) => {
      const [low, high]: AutoMovieVector3Tuple[] = [i, i + 1].map((k) => whole.at(cervicale + 0.05 * (k - 1), -90));
      return (high![2] - low![2]) / (high![1] - low![1]);
    });
    const least: number[] = slopes.map((__, i) => Math.min(...slopes.slice(0, i + 1)));
    // The back leans forward to cervicale and the nape rises straighter. A slope of a tenth is less than six degrees.
    assert.ok(slopes.every((slope, i) => slope - least[i]! <= 0.1), `leans by ${slopes.map((slope) => slope.toFixed(2)).join(" ")}`);
  });

  test("has one waist between the high hip and the chest, or one belly and one hollow at the ribs", (): void => {
    const { trunk: { form }, whole } = lay();
    const [hip, chest]: [number, number] = [form.hip!.highHip, form.stations.find(({ section }) => section === "chest")!.place];
    const half = (place: number): number => Math.max(...Array.from({ length: 19 }, (__, i) => whole.at(place, 45 - 5 * i)[0]));
    const turns: number[] = turnsOf(hip, chest, half);
    // Whose waist is stated longer than the ribs under the breast is broadest at the belly and narrowest at the ribs.
    const most: number = body.waistCircumference < body.underbustCircumference ? 1 : 2;
    assert.ok(turns.length <= most, `turns at ${turns.map((place) => `${place.toFixed(2)}: ${half(place).toFixed(1)}`).join(", ")}`);
  });

  test("carries the outer side of the arm in one arc from the acromion to the middle of the humerus", (): void => {
    const { way, tube: { at } } = layArm();
    const [x, y]: [number, number] = [way[2]![0] - way[1]![0], way[2]![1] - way[1]![1]];
    // Square to the humerus, away from the body.
    const out = (place: number): number => Math.max(...Array.from({ length: 36 }, (__, i) => at(place, 10 * i))
      .map(([px, py]) => ((py - way[1]![1]) * x - (px - way[1]![0]) * y) / AutoMovieGeometryMath.hypot(x, y)));
    const turns: number[] = turnsOf(0.95, 1.55, out);
    assert.ok(turns.length <= 1, `turns at ${turns.map((place) => `${place.toFixed(2)}: ${out(place).toFixed(1)}`).join(", ")}`);
  });

  test("keeps the trunk below the neck whatever breadth the neck base tries", (): void => {
    const { trunk, whole } = lay();
    const { stations }: IHumanLimbForm = trunk.form;
    // The section over the chest is the last one that no girth of the neck sizes.
    const chest: number = stations.findIndex(({ section }) => section === "chest");
    // Another trial of the tape moves only the sections from the side neck points on whose two sides the median sets.
    const side: number = stations.find(({ level, also }) => level === "sideNeck" || also === "sideNeck")!.place;
    const trial: IHumanLimbForm = {
      ...trunk.form,
      stations: stations.map((station) => station.place < side || station.median?.front === undefined || station.median.behind === undefined ? station : { ...station, ratio: 0.9 * station.ratio }),
    };
    const { off, place, first, difference } = apart(whole.at, fit(trunk, trial).at, stations[0]!.place, stations[chest]!.place);
    assert.ok(off <= CALLIPER, `${off.toFixed(3)} mm at ${place.toFixed(2)}, first ${first}, worst ${difference}`);
  });
});
