import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { inspectHumanStageSection } from "../../test/stage-witness/inspectHumanStageSection";
import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { layHumanThigh } from "./layHumanThigh";
import { measureHumanThighWall } from "./measureHumanThighWall";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { shapeHumanFold } from "./shapeHumanFold";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Places on the leg, of whose bone 400 mm go to one place. */
const SEAT: number = 0;
const TAPE: number = 0.25;
const FREE: number = 0.5;
const CLEAR: number = 7;

test.each([6, 354, 21, 339, 352.5])("the medial support finds a crossing centred at %s degrees between clear rays", (centre) => {
  const reads: number[] = [];
  const distance = (turn: number): number => {
    reads.push(turn);
    const delta = (turn - centre + 540) % 360 - 180;
    return 1 - (delta / 3) ** 2;
  };
  const support = measureHumanThighWall(distance, 0, true);
  assert.equal(support, 1);
  assert.equal(reads.length, 25);
  assert.equal(reads.at(-1), centre);
  assert.equal(measureHumanThighWall((turn) => Math.min(0, distance(turn)), 0, true), 0);
  assert.equal(measureHumanThighWall(distance, centre, false), 1);
});

test("staggered bearings stay clear through the seat, rising fold and free thigh", () => {
  for (let i = 1; i < 16; ++i) {
    const place = SEAT + i * (FREE - SEAT) / 16;
    for (let k = 0; k < 42; ++k) {
      const turn = (k + (i % 2 ? 0.25 : 0.75)) * 360 / 42;
      const [x] = thigh.at(place, turn);
      assert.ok(x >= CLEAR - 1e-6, `${place} at ${turn} degrees reaches ${x}`);
    }
  }
});
const BODY = { hipCircumference: 940, thighCircumference: 560 } as Parameters<typeof prepareHumanLimbTube>[3];

/** A round tube round straight bones, as broad as the girth makes it. */
function tube(
  tape: "hipCircumference" | "thighCircumference", joints: readonly AutoMovieVector3Tuple[], [from, to]: readonly [number, number], body: typeof BODY = BODY, wall?: number,
): IHumanLimbTube {
  const stations: IHumanLimbForm.IStation[] = [from, to].map((place) => ({ place, girth: { [tape]: 1 }, ratio: 1, square: 0, side: 0, front: 0 }));
  return prepareHumanLimbTube(
    { stations, swellings: {}, reach: { from, to, root: from, depth: 0.5, ...(wall !== undefined && { wall: joints.map(() => wall) }) } }, joints, [0, 0, 1], body);
}
const trunk: IHumanLimbTube = tube("hipCircumference", [[0, 700, 0], [0, 800, 0], [0, 900, 0]], [0, 2]);
/** As every leg, it is cut at the plane between the two. */
const own: IHumanLimbTube = tube("thighCircumference", [[95, 850, 0], [95, 450, 0], [95, 50, 0]], [-0.1, 2], BODY, 95 - CLEAR);
const foldOf = (girth: number, way: number = 100): IHumanFold => shapeHumanFold(trunk, [95, 850, 0], CLEAR, way, girth);
const fold: IHumanFold = foldOf(560);
const thigh: IHumanLimbTube = layHumanThigh(own, trunk, fold, [SEAT, TAPE, FREE], () => CLEAR);

const TURNS: readonly number[] = Array.from({ length: 24 }, (_, i) => 15 * i);
/** How far apart two points lie. */
const apart = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(a, b));
/** Point of the fold in a direction from the bone. Its sides are drawn out or in, so its own points stand beside their directions. */
function foldTowards(turn: number, section: IHumanFold = fold): readonly [number, number] {
  const [cos, sin]: [number, number] = [AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180)];
  const asideOf = ([left, ahead]: readonly [number, number]): number => ahead * cos - (95 - left) * sin;
  let [low, high]: [number, number] = [turn - 30, turn + 30];
  for (let round: number = 0; round < 40; ++round) {
    const middle: number = (low + high) / 2;
    if (asideOf(section.at(middle)) < 0) low = middle;
    else high = middle;
  }
  return section.at(low);
}

test.each([[0.25, true], [0.49, true], [0.5, true], [0.51, false], [0.75, false]] as const)(
  "the thigh cut accepts a vertical shift and bearing change at %s percent and degrees only within budget",
  (error, pass): void => {
    // A circular reference with 200 mm diameter gives a 1 mm
    // displacement budget even though this tape lies at y = 750.
    const diameter: number = 200;
    const cut: IHumanFold = foldOf(Math.PI * diameter);
    const skin: IHumanLimbTube = layHumanThigh(own, trunk, cut, [SEAT, TAPE, FREE], () => CLEAR);
    const shift: number = diameter * error / 100;
    const raised: IHumanLimbTube = tube(
      "thighCircumference",
      [[95, 850 + shift, 0], [95, 450 + shift, 0], [95, 50 + shift, 0]],
      [-0.1, 2], BODY, 95 - CLEAR,
    );
    const moved = layHumanThigh(raised, trunk, cut, [SEAT, TAPE, FREE], () => CLEAR);
    const original = skin.at(TAPE, 180);
    const actual = moved.at(TAPE, 180);
    assert.equal(humanApproximation.position(actual, original, diameter), pass);
    assert.equal(humanApproximation.position(AutoMovieGeometrySolidVector.sub(actual, original), [0, 0, 0], diameter), pass);
    assert.equal(humanApproximation.size(diameter - shift, diameter), pass);
    assert.equal(humanApproximation.size(shift, 0, diameter), pass);
    assert.equal(humanApproximation.angle(-180 + error, 180), pass);
    assert.ok(humanApproximation.angle(-180, 180));
  },
);

test.each([520, 560])("the finished %d mm thigh fits without taping the flat hip first", (girth): void => {
  // The local reference length for a point is the diameter of a
  // circle of the requested girth. No world coordinate sets it.
  const diameter: number = girth / Math.PI;
  const section: IHumanFold = foldOf(girth);
  const skin: IHumanLimbTube = layHumanThigh(own, trunk, section, [SEAT, TAPE, FREE], () => CLEAR);
  const count: number = 168;
  const points: AutoMovieVector3Tuple[] = Array.from({ length: count }, (_, i) =>
    skin.at(TAPE, 360 * i / count));
  const reference: AutoMovieVector3Tuple[] = [];
  let greatest: number = 0;
  for (const [i, point] of points.entries()) {
    // Locate the bearing by bisection on the original continuous cut.
    // The consumer has resampled the cut and intersected its chords.
    const [x, z] = foldTowards(360 * i / count, section);
    const expected: AutoMovieVector3Tuple = [x, 750, z];
    reference.push(expected);
    greatest = Math.max(greatest, apart(point, expected));
    assert.ok(humanApproximation.position(point, expected, diameter), `${i}: ${point} for ${expected}`);
  }
  assert.ok(greatest > 0);
  // Diameters lie in one horizontal plane. Their angle measures
  // rotation about its vertical axis, without a free twist.
  for (let i: number = 0; i < count / 2; ++i) {
    const opposite: number = i + count / 2;
    assert.ok(humanApproximation.direction(
      AutoMovieGeometrySolidVector.sub(points[opposite]!, points[i]!),
      AutoMovieGeometrySolidVector.sub(reference[opposite]!, reference[i]!),
    ));
  }
  // Cauchy's perimeter formula integrates projected widths over a
  // half turn, independently of the fitted tape's convex hull walk.
  let sum: number = 0;
  for (let i: number = 0; i < 360; ++i) {
    const angle: number = i * Math.PI / 360;
    const x: number = AutoMovieGeometryMath.cos(angle);
    const z: number = AutoMovieGeometryMath.sin(angle);
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const [left, , ahead] of points) {
      const projection: number = (left - 95) * x + ahead * z;
      low = Math.min(low, projection);
      high = Math.max(high, projection);
    }
    sum += high - low;
  }
  const actual: number = Math.PI * sum / 360;
  assert.ok(humanApproximation.size(actual, girth), `${actual} for ${girth}`);
  assert.equal(section.flat, 0);
  // One round section, the estimated rear depth, its first correction
  // and the secant through those two readings.
  assert.ok(section.trials <= 4, `${section.trials} tapes, ${actual} mm, ${greatest} mm`);
});

test.each([8, 16])("the rising fold shares one tangent and outward normal with the tape on %d rear rays", (count): void => {
  // The fold reaches the skin above the measured ring on these rays.
  // Use different tape lengths and sample between the drawing columns.
  for (const [girth, drop] of [[552, 68], [608, 54], [671, 85]] as const) {
    const tape = drop / 400;
    const skin = layHumanThigh(own, trunk, foldOf(girth, drop), [SEAT, tape, FREE], () => CLEAR);
    const step = 1e-5;
    const distance = 400 * step;
    for (let i = 0; i < count; ++i) {
      const turn = 206 + 50 * (i + 0.5) / count;
      const at = skin.at(tape, turn);
      const along = AutoMovieGeometrySolidVector.sub(skin.at(tape, turn + 0.1), skin.at(tape, turn - 0.1));
      const radial = AutoMovieGeometrySolidVector.sub(at, own.frame(tape).origin);
      const normals = ([-1, 1] as const).map((sign) => {
        const near = skin.at(tape + sign * step, turn);
        const far = skin.at(tape + 2 * sign * step, turn);
        const tangent = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(far, near), sign);
        const normal = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(tangent, along));
        const gap = apart(AutoMovieGeometrySolidVector.sub(near, AutoMovieGeometrySolidVector.scale(tangent, sign)), at);
        assert.ok(gap < distance / 100, `gap ${gap} mm at ${turn}`);
        assert.ok(normal && AutoMovieGeometrySolidVector.dot(normal, radial) > 0, `reversal at ${turn}`);
        return { tangent, normal };
      });
      const [above, below] = normals;
      assert.ok(above && below);
      const difference = apart(above.tangent, below.tangent) / distance;
      assert.ok(difference < 0.01, `${girth} mm at ${turn} degrees changes slope by ${difference}`);
      assert.ok(apart(above.normal, below.normal) < 0.01, `normal at ${turn}`);
    }
  }
});

/** Tape round a fold, on the points that size it. */
const tapeOf = (section: IHumanFold): number => tapeHumanPoints(Array.from({ length: 42 }, (_, i) => section.at(360 * i / 42)));

test.each([8, 16])("the thigh shares its cubic weights and the tangent section across %d front rays", (count): void => {
  const reads: number[] = [];
  const measured: IHumanLimbTube = {
    ...own,
    at(place, turn) {
      if (place === TAPE + 1e-3) reads.push(turn);
      return own.at(place, turn);
    },
  };
  let levels = 0;
  const middle = own.frame((TAPE + FREE) / 2).origin[1];
  const surface = layHumanThigh(measured, trunk, fold, [SEAT, TAPE, FREE], (height) => {
    if (height === middle) ++levels;
    return CLEAR;
  });
  const rays = Array.from({ length: count }, (_, i) => 80.5 + i);
  const places = [TAPE / 2, TAPE, TAPE + (FREE - TAPE) / 2, FREE];
  const expected = places.map((place) => rays.map((turn) => thigh.at(place, turn)));
  assert.equal(reads.length, 0);
  const actual = places.map((place) => rays.map((turn) => surface.at(place, turn)));
  assert.deepEqual(actual, expected);
  // One level for the cubic row. The tangent needs at most 24 plane
  // probes and one innermost point besides the requested rays.
  assert.deepEqual([levels, reads.length <= 25 + count], [1, true], JSON.stringify({ levels, reads: reads.length }));
});

test.each([8, 16])("the thigh locates a common bone once and the wall once on each of %d rays", (count): void => {
  let bone = 0;
  let wall = 0;
  const fitted = shapeHumanFold({
    ...trunk,
    over(point, place, contact) {
      if (point[0] === 95 && point[2] === 0) ++bone;
      if (Math.abs(point[0] - CLEAR) < 1e-10) ++wall;
      return trunk.over(point, place, contact);
    },
  }, [95, 850, 0], CLEAR, 100, 560);
  const preparation = wall;
  for (let i = 0; i < count; ++i) {
    const turn = 60.5 + i / 4;
    assert.deepEqual(fitted.at(turn), fold.at(turn));
  }
  assert.deepEqual([bone, wall - preparation], [1, count]);
});

test.each([8, 16])("the fold and its %d rays locate each fixed trunk section once", (count): void => {
  const heights: number[] = [];
  const measured: IHumanLimbTube = {
    ...trunk,
    placeOf(point) {
      heights.push(point[1]);
      return trunk.placeOf(point);
    },
  };
  const fitted = shapeHumanFold(measured, [95, 850, 0], CLEAR, 100, 560);
  for (let i = 0; i < count; ++i) assert.deepEqual(fitted.at(i + 0.5), fold.at(i + 0.5));
  const projections = heights.length;
  heights.length = 0;
  const surface = layHumanThigh(own, measured, fitted, [SEAT, TAPE, FREE], () => CLEAR);
  assert.deepEqual(surface.at(FREE, 90), own.at(FREE, 90));
  assert.equal(heights.length, 0);
  for (const place of [SEAT, TAPE / 2, TAPE + 0.05, SEAT])
    for (let i = 0; i < count; ++i)
      assert.deepEqual(surface.at(place, i + 90), thigh.at(place, i + 90));
  // The seat and the neighbouring section above it determine all tangents.
  assert.deepEqual([projections, heights.length, new Set(heights).size], [1, 2, 2]);
});

test("the thigh is the half of the trunk at the seat", (): void => {
  const [right, , ahead]: AutoMovieVector3Tuple = trunk.at(1.5, 0);
  // The outer half of the directions meets no parting plane.
  for (const turn of TURNS.filter((one) => one >= 105 && one <= 255)) {
    const [x, y, z]: AutoMovieVector3Tuple = thigh.at(SEAT, turn);
    assert.equal(y, 850);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, z) - AutoMovieGeometryMath.hypot(right, ahead)) < 1e-3, `${turn}: ${x}, ${z}`);
  }
});

test.each([8, 16])("the outer thigh keeps the tangent of its three widths over %d cuts when the hip leans forward", (count): void => {
  // The bone at the seat is forward of the thigh. Its outside column
  // then lies behind that origin at the tape, clear of the held fold.
  const tape = 50 / 400;
  const low = 0.6;
  let ends = 0;
  const leaning: IHumanLimbTube = {
    ...own,
    at(place, turn) {
      if (place === low && turn === 180) ++ends;
      const [x, y, z] = own.at(place, turn);
      return [x, y, z + 40 * Math.max(0, 1 - place / tape)];
    },
  };
  const fitted = foldOf(640, 50);
  const skin = layHumanThigh(leaning, trunk, fitted, [SEAT, tape, low], () => CLEAR);
  const width = (place: number): number => skin.at(place, 180)[0];
  const top = width(SEAT);
  const at = width(tape);
  assert.equal(ends, 0);
  const end = own.at(low, 180)[0];
  const before = (at - top) / tape;
  const after = (end - at) / (low - tape);
  const tangent = (before * (low - tape) + after * tape) / low;
  const step = 1e-5;
  const slope = (width(tape + step) - at) / step;
  const cuts = Array.from({ length: count }, (_, i) => (i + 1) * low / (count + 1));
  const sampled = cuts.map(width);
  assert.deepEqual(cuts.slice().reverse().map(width).reverse(), sampled);
  assert.ok(Math.abs(slope - tangent) < 1, `${slope} for ${tangent} mm per bone`);
  // Below the tape the straight free tube has constant width. Its
  // displacement is the unique cubic matching both widths and slopes.
  const span = low - tape;
  for (const place of cuts) {
    if (place <= tape) continue;
    const t = (place - tape) / span;
    const rest = 1 - t;
    const expected = at + t * (t * (3 - 2 * t) * (end - at) + span * (rest * rest) * tangent);
    assert.ok(Math.abs(width(place) - expected) < 1e-8, `${place} for ${expected} mm`);
  }
  assert.equal(ends, 1);
});

test("the thigh never crosses the plane between the two", (): void => {
  for (let place: number = -0.1; place <= 0.6; place += 0.05)
    for (const turn of TURNS) assert.ok(thigh.at(place, turn)[0] >= 0, `${place.toFixed(2)} at ${turn}`);
});

test("between measured rays a short fold also stays on its own side of the plane", () => {
  const short = layHumanThigh(own, trunk, foldOf(560, 50), [SEAT, TAPE / 2, FREE], () => CLEAR);
  for (const turn of [0, 0.25, 2.625, 7.5, 352.5, 359.75])
    for (let i = 0; i < 40; ++i) {
      const [x, y] = short.at(i / 100, turn);
      assert.ok(x >= CLEAR - 1e-8, `${turn} at ${y}: ${x}`);
      assert.ok(Math.abs(y - (850 - 4 * i)) < 1e-8);
    }
});

test.each([0.054, 0.062])("the thigh follows a plane leaning by %s from the seat down", (lean): void => {
  // At the seat the plane lies at 1.6 or 0.8 mm, under the 1.75 mm allowance for the buried ends.
  const plane = (height: number): number => CLEAR - lean * (height - 750);
  const leaning: IHumanLimbTube = layHumanThigh(own, trunk, fold, [SEAT, TAPE, FREE], plane);
  for (let place: number = SEAT; place <= TAPE + 1e-9; place += 0.025) {
    const [inner, height]: AutoMovieVector3Tuple = leaning.at(place, 0);
    // With an upright way out of the seat it lies 0.8 beside the plane.
    assert.ok(Math.abs(inner - plane(height)) < 0.2, `${place.toFixed(3)}: ${inner} for ${plane(height)}`);
  }
});

test("a thigh that is rounder than its fold does not pass the plane on the way between them", (): void => {
  // Two heavy thighs under a hip that is broader than both, whose fold lies flat on the plane.
  const body = { hipCircumference: 1680, thighCircumference: 1160 } as typeof BODY;
  const hip: IHumanLimbTube = tube("hipCircumference", [[0, 700, 0], [0, 800, 0], [0, 900, 0]], [0, 2], body);
  const round: IHumanLimbTube = tube("thighCircumference", [[95, 850, 0], [115, 450, 0], [140, 50, 0]], [-0.1, 2], body, 83);
  const heavy: IHumanLimbTube = layHumanThigh(round, hip, shapeHumanFold(hip, [95, 850, 0], 12, 30, 1160), [SEAT, 0.075, 0.9], () => 12);
  for (let place: number = 0.1; place < 0.9; place += 0.05)
    for (const turn of TURNS) assert.ok(heavy.at(place, turn)[0] >= 12 - 1e-9, `${heavy.at(place, turn)[0].toFixed(1)}, ${place.toFixed(2)} at ${turn}`);
});

test("the thigh has the section of the fold at its tape and its own skin farther down", (): void => {
  for (const turn of TURNS) {
    const [x, y, z]: AutoMovieVector3Tuple = thigh.at(TAPE, turn);
    const [left, ahead] = foldTowards(turn);
    // The skin meets the chords between points of the outline 1 degree apart, which pass it by less than 0.1.
    assert.ok(apart([x, y, z], [left, 750, ahead]) < 0.1, `${turn}: ${x}, ${y}, ${z} for ${left}, ${ahead}`);
    for (const place of [FREE, 1.5]) assert.deepEqual(thigh.at(place, turn), own.at(place, turn));
  }
});

test.each([32, 64])("the outer thigh changes curvature continuously over %d intervals above the tape", (count): void => {
  // The seat and thigh are straight tubes. On these released columns
  // opposite curvatures used to meet on a single row. Even when that
  // join falls between samples the whole reversal then takes at most
  // three differences. A smooth turn across at least 0.7 of the
  // interval has over 22 steps here. Even four times its mean rate
  // of change takes less than a quarter of the reversal per step.
  let reads: number = 0;
  const tube: IHumanLimbTube = {
    ...own,
    at(place: number, turn: number): AutoMovieVector3Tuple {
      ++reads;
      return own.at(place, turn);
    },
  };
  const skin: IHumanLimbTube = layHumanThigh(tube, trunk, fold, [SEAT, TAPE, FREE], () => CLEAR);
  for (const turn of [150, 180, 210]) {
    const side = (i: number): number => skin.at(TAPE * i / count, turn)[0];
    const data: number[] = Array.from({ length: count + 1 }, (_, i) => side(i));
    const work: number = reads;
    for (let i = count - 1; i > 0; --i) assert.equal(side(i), data[i]);
    assert.equal(reads, work);
    const bends: number[] = data.slice(1, -1).map((x, i) => data[i]! - 2 * x + data[i + 2]!);
    const range: number = Math.max(...bends) - Math.min(...bends);
    const jump: number = Math.max(...bends.slice(1).map((next, i) => Math.abs(next - bends[i]!)));
    assert.ok(jump < range / 4, `${turn} degrees, ${jump} of ${range}`);
  }
});

test("the held rear thigh changes depth curvature continuously above the fold", () => {
  // Follow the attached back of the thigh through the turn, clear of
  // both the seat and the rising crease. Two quadratics meeting at one
  // tangent put the whole curvature change in at most three steps,
  // even when their join falls between samples.
  for (const turn of [280, 290]) for (const count of [64, 128]) {
    const depths = Array.from({ length: count + 1 }, (_, i) =>
      thigh.at(TAPE * (0.2 + 0.55 * i / count), turn)[2]);
    const bends = depths.slice(1, -1).map((z, i) => depths[i]! - 2 * z + depths[i + 2]!);
    const range = Math.max(...bends) - Math.min(...bends);
    const jump = Math.max(...bends.slice(1).map((next, i) => Math.abs(next - bends[i]!)));
    assert.ok(jump < range / 4, `${turn} degrees over ${count} cuts, ${jump} of ${range}`);
  }
});

test.each([8, 16])("the outer thigh carries its radial tangent across %d oblique rays", (count): void => {
  // Both sides of the lateral meridian, clear of the rising fold.
  // The straight round tube has no motion of its own across a ray.
  const low = 0.6;
  const skin = layHumanThigh(own, trunk, fold, [SEAT, TAPE, low], () => CLEAR);
  const turns = Array.from({ length: count }, (_, i) => 150 + 60 * (i + 0.5) / count);
  for (const turn of turns) {
    const angle = turn * Math.PI / 180;
    const reach = (place: number): number => {
      const [x, , z] = skin.at(place, turn);
      return (x - 95) * -AutoMovieGeometryMath.cos(angle) + z * AutoMovieGeometryMath.sin(angle);
    };
    const top = reach(SEAT);
    const at = reach(TAPE);
    const end = reach(low);
    assert.ok(skin.at(TAPE, turn)[0] >= 0.8 * fold.seat.outside);
    const before = (at - top) / TAPE;
    const after = (end - at) / (low - TAPE);
    const tangent = (before * (low - TAPE) + after * TAPE) / low;
    // The same millimetre per 400 mm bone as on the front and side.
    const slope = (reach(TAPE + 1e-5) - at) / 1e-5;
    assert.ok(Math.abs(slope - tangent) < 1, `${turn} degrees, ${slope} for ${tangent}`);
  }
});

test("the front shares its tangent across an unevenly spaced seat, fold and free thigh", () => {
  const low = 0.6;
  const skin = layHumanThigh(own, trunk, fold, [SEAT, TAPE, low], () => CLEAR);
  const front = (place: number): number => skin.at(place, 90)[2];
  const before = (front(TAPE) - front(SEAT)) / (TAPE - SEAT);
  const after = (front(low) - front(TAPE)) / (low - TAPE);
  const tangent = (before * (low - TAPE) + after * (TAPE - SEAT)) / (low - SEAT);
  // The tangent is in mm per bone. A millimetre per bone is 1/400 of the run.
  assert.ok(Math.abs((front(TAPE + 1e-5) - front(TAPE)) / 1e-5 - tangent) < 1);
  assert.deepEqual(skin.at(low, 90), own.at(low, 90));
});

test("a level 20 mm above a low tape samples only the upper arc on the drawn columns", () => {
  // The tape is 50 mm below the seat. The three cuts are all above it.
  // Unlike the 90 degree tangent, front support can pass between columns.
  const tape: number = 50 / 400;
  const levels: readonly number[] = [810, 820, 830];
  const skin = layHumanThigh(own, trunk, foldOf(560, 50), [SEAT, tape, FREE], () => CLEAR);
  const turns: readonly number[] = Array.from({ length: 42 }, (_, i) => 360 * i / 42);
  // The two columns straddling 90 degrees still start on the circular
  // hip, on opposite sides of the thigh axis, clear of the inner wall.
  const radius = trunk.at(1.5, 0)[0];
  for (const index of [10, 11]) {
    const [x, , z] = skin.at(SEAT, turns[index]!);
    assert.ok(index === 10 ? x < 95 : x > 95);
    assert.ok(Math.abs(z - Math.sqrt(radius * radius - x * x)) < 0.01);
  }
  for (const height of levels) {
    const place: number = (850 - height) / 400;
    const drawn = turns.map((turn) => skin.at(place, turn));
    assert.ok(drawn.every(([x, y]) => x >= CLEAR - 1e-8 && Math.abs(y - height) < 1e-8));
    const front: number = Math.max(...drawn.map(([, , z]) => z));
    const back: number = Math.min(...drawn.map(([, , z]) => z));
    assert.ok(front > 0 && back < 0);
    // Reversing traversal must neither move the plane nor change the winner.
    assert.deepEqual([...turns].reverse().map((turn) => skin.at(place, turn)).reverse(), drawn);
  }
});

test("the skin runs through the seat, the tape and the end of the fold without an edge", (): void => {
  const step: number = 1e-3;
  for (const place of [SEAT, TAPE, FREE]) for (const turn of TURNS) {
    const [before, at, after]: AutoMovieVector3Tuple[] = [place - step, place, place + step].map((one) => thigh.at(one, turn));
    // The skin goes 0.4 mm along the bone in a step, and a hundredth of that is a turn of half a degree.
    assert.ok(apart(AutoMovieGeometrySolidVector.sub(at!, before!), AutoMovieGeometrySolidVector.sub(after!, at!)) < 4e-3, `${place} at ${turn}: ${apart(AutoMovieGeometrySolidVector.sub(at!, before!), AutoMovieGeometrySolidVector.sub(after!, at!))}`);
  }
});

test.each([520, 560, 640, 680, 760])("a fold with a tape of %d mm has it", (girth): void => {
  assert.ok(Math.abs(tapeOf(foldOf(girth)) - girth) < 0.02, `${tapeOf(foldOf(girth))}`);
});

test.each([[20, 560], [20, 700], [100, 560], [100, 640], [100, 760]])("outside its bone a fold %d mm down with a tape of %d has the line of the hip and only its sides move", (way, girth): void => {
  const { at }: IHumanFold = foldOf(girth, way);
  const [left, , ahead] = trunk.at(1.5, 0);
  const radius: number = AutoMovieGeometryMath.hypot(left, ahead);
  /** The skin against that of the hip in the same direction, to the side and to the front or the back. */
  const sharesAt = (turns: readonly number[], axis: 0 | 1): number[] => turns.map((turn) => {
    const [cos, sin]: [number, number] = [-AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180)];
    const half: number = Math.sqrt(radius * radius - (95 * sin) * (95 * sin)) - 95 * cos;
    return (at(turn)[axis] - [95, 0][axis]!) / (half * [cos, sin][axis]!);
  });
  const [front, back]: number[][] = [[105, 120, 135, 150, 165], [195, 210, 225, 240, 255]];
  for (const shares of [sharesAt([...front!, ...back!], 0), sharesAt(front!, 1), sharesAt(back!, 1)])
    assert.ok(Math.max(...shares) - Math.min(...shares) < 2e-3, shares.join());
});

test("outwards, where the fold runs out, the back goes in less than under the seat", (): void => {
  const { at }: IHumanFold = foldOf(560);
  const radius: number = trunk.at(1.5, 90)[2];
  /** How far the skin has gone in from the hip, as a share of the hip's own way back. */
  const inAt = (turn: number): number => {
    const [cos, sin]: [number, number] = [-AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180)];
    return 1 - at(turn)[1] / ((Math.sqrt(radius * radius - (95 * sin) * (95 * sin)) - 95 * cos) * sin);
  };
  // Own: a tenth less already ends the fold before the outer side. With one share for the whole back it crossed the thigh as a level step.
  assert.ok(inAt(270) > 0 && inAt(225) < 0.9 * inAt(270), [225, 240, 255, 270].map(inAt).join());
});

test("the shorter the tape, the rounder the fold is beside the other thigh", (): void => {
  /** Skin at the plane, by how far the fold lies within a millimetre of it. */
  const flats: number[] = [771, 758, 560].map((girth) => {
    const own: IHumanFold = foldOf(girth);
    const met: number[] = Array.from({ length: 721 }, (_, i) => own.at(i / 4 - 90)).filter(([left]) => left < CLEAR + 1).map(([, ahead]) => ahead);
    return Math.max(...met) - Math.min(...met);
  });
  assert.ok(flats[0]! > flats[1]! && flats[1]! >= flats[2]! && flats[2]! < 60, flats.join());
});


test.each([560, 640, 720, 760])("a tape of %d mm is met in a few trials", (girth): void => {
  // With 24 halvings of the flat side it took 27 and more.
  const { trials } = foldOf(girth);
  assert.ok(trials <= 12, `${trials}`);
});

test("the fold reads no direction twice, and few of the thigh's own tape", (): void => {
  const reads: number[] = [];
  let foldReads: number = 0;
  const counted = layHumanThigh({ ...own, at(place, turn) {
    if (place === TAPE) reads.push(turn);
    return own.at(place, turn);
  } }, trunk, { ...fold, at(turn) {
    ++foldReads;
    return fold.at(turn);
  } }, [SEAT, TAPE, FREE], () => CLEAR);
  for (const place of [SEAT, FREE]) assert.deepEqual(counted.at(place, 0), thigh.at(place, 0));
  assert.equal(foldReads, 0);
  assert.equal(reads.length, 0);
  for (const turn of [0, 90, 120, 359, 0]) assert.deepEqual(counted.at(TAPE, turn), thigh.at(TAPE, turn));
  // The 24 directions that find its way past the plane, the innermost one, 120 is of them, and 359. It read all 360 before.
  assert.ok(reads.length <= 26, `${reads.length}`);
  assert.equal(new Set(reads).size, reads.length);
  const known: number = reads.length;
  assert.deepEqual(counted.at(TAPE, 0.25), thigh.at(TAPE, 0.25));
  assert.deepEqual(counted.at(TAPE, 0.25), thigh.at(TAPE, 0.25));
  assert.equal(reads.length, known + 1);
  // 84 round the fold, and between them again only where it turns into the plane, which is less than half of the way round. It read 360 before.
  assert.ok(foldReads >= 84 && foldReads < 84 * 1.5, `${foldReads}`);
});

test("the buried medial wall stays apart while the outer seat keeps its tangent", (): void => {
  const plane = (height: number): number => CLEAR - 0.062 * (height - 750);
  const leaning = layHumanThigh(own, trunk, fold, [SEAT, TAPE, FREE], plane);
  for (const step of [0.001, 0.0005]) {
    const [inner, height] = leaning.at(-step, 0);
    assert.ok(Math.abs(inner - 0.8) < 1e-9 && inner > plane(height));
    const [left, , ahead] = trunk.at(1.5, 0);
    assert.ok(inner < AutoMovieGeometryMath.hypot(left, ahead));
    for (const turn of [135, 180, 225]) {
      const before = leaning.at(-step, turn);
      const at = leaning.at(SEAT, turn);
      const after = leaning.at(step, turn);
      assert.ok(apart(AutoMovieGeometrySolidVector.sub(at, before), AutoMovieGeometrySolidVector.sub(after, at)) < 4e-3 * step / 0.001);
    }
  }
});

test.each([680, 718, 731, 758, 771])("the outer arc has absolute support at a %d mm fold", (girth): void => {
  const [x, , z] = trunk.at(1.5, 0);
  const radius: number = AutoMovieGeometryMath.hypot(x, z);
  const depth: number = Math.sqrt(radius * radius - 95 * 95);
  for (const way of [0, 100]) {
    const section = foldOf(girth, way);
    assert.ok(Math.abs(tapeOf(section) - girth) < 0.02);
    const { at, outside, front, back, flat } = section;
    const samples = Array.from({ length: 42 }, (_, i) => at(360 * i / 42));
    assert.ok(Math.abs(Math.max(...samples.map(([left]) => left)) - outside) < 1e-3);
    assert.ok(Math.abs(Math.max(...samples.map(([, ahead]) => ahead)) - front) < 1e-3);
    assert.ok(Math.abs(Math.min(...samples.map(([, ahead]) => ahead)) - back) < 1e-3);
    // At zero drop only a tape outside the range of the inside rounding
    // can move the outer side. At 100 mm the two parabolas allow 62.5 mm
    // and the side can take its 1.03 breadth and 7 mm clearance.
    if (way === 100) assert.ok(Math.abs(outside - (1.03 * radius + CLEAR)) < 1e-3);
    else if (flat === 0) assert.ok(outside <= radius + 1e-3);
    else if (flat === 1) assert.ok(outside >= radius - 1e-3);
    else assert.ok(Math.abs(outside - radius) < 1e-3);
    // Undo the three measured stretches about the bone. Every point
    // outside the bone must recover the original round hip in mm.
    const fore: number = at(90)[1];
    /** Way across from the bone on the hip. */
    const acrossOf = (left: number): number => 95 + (left - 95) * (radius - 95) / (outside - 95);
    // Behind, the skin has one stretch where the fold has run out, so its innermost point there tells it.
    const [last, aft] = at(255);
    const deep: number = Math.sqrt(radius * radius - acrossOf(last) * acrossOf(last));
    for (const turn of TURNS.filter((one) => one >= 90 && one <= 255)) {
      const [left, ahead] = at(turn);
      const across: number = acrossOf(left);
      const along: number = ahead * (ahead > 0 ? depth / fore : deep / -aft);
      assert.ok(Math.abs(AutoMovieGeometryMath.hypot(across, along) - radius) < 1e-3, `${way} mm at ${turn}`);
    }
  }
});

test("an adaptive inter-ray check catches creases and medial crossings hidden halfway between retained rays", (): void => {
  const retainedCount: number = 42;
  const fineCount: number = 84;
  // Build a closed 1-band triangle mesh between two horizontal levels around the thigh axis
  // in skin metres (+X forward, +Y up, +Z right) so #9073 inspectHumanStageSection slices it independently.
  const toSkin = ([lx, uy, fz]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [fz * 0.001, uy * 0.001, -lx * 0.001];
  const makeBand = (ring: readonly AutoMovieVector3Tuple[]) => {
    const n: number = ring.length;
    const positions: number[] = [];
    for (const dy of [-2, 2]) {
      for (const [x, y, z] of ring) {
        const [sx, sy, sz] = toSkin([x, y + dy, z]);
        positions.push(sx, sy, sz);
      }
    }
    const indices: number[] = [];
    for (let i: number = 0; i < n; ++i) {
      const next: number = (i + 1) % n;
      indices.push(i, next, n + next, i, n + next, n + i);
    }
    return { positions, indices };
  };
  const place: number = (SEAT + TAPE) / 2;
  const fineRing: AutoMovieVector3Tuple[] = Array.from({ length: fineCount }, (_, i) => thigh.at(place, 360 * i / fineCount));
  // Baseline thigh between SEAT and TAPE stays clear of the medial parting plane on EVERY half-ray too.
  for (const pt of fineRing) assert.ok(pt[0] >= CLEAR - 1e-6, `inter-ray medial crossing: ${pt}`);
  const origin: AutoMovieVector3Tuple = toSkin([95, fineRing[0]![1], 0]);
  const sectionSpec = {
    feature: "thighMidSaddle",
    side: "left" as const,
    origin,
    normal: [0, 1, 0] as AutoMovieVector3Tuple,
    uAxis: [1, 0, 0] as AutoMovieVector3Tuple,
    vAxis: [0, 0, 1] as AutoMovieVector3Tuple,
    positionTolerance: 0.005,
    curvatureTolerance: 2.0,
  };
  const cleanMesh = makeBand(fineRing);
  const cleanFindings = inspectHumanStageSection("isolatedLoft", cleanMesh.positions, cleanMesh.indices, sectionSpec, [retainedCount, fineCount]);
  assert.deepEqual(cleanFindings, []);

  // Inject an inter-ray crease ONLY at odd indices (halfway between the 42 retained rays).
  // All 42 retained rays stay bit-for-bit identical, yet the fine inter-ray check catches it.
  const creasedRing: AutoMovieVector3Tuple[] = fineRing.map(([x, y, z], i) =>
    i === 21 ? [x, y, z - 12] : [x, y, z],
  );
  for (let i: number = 0; i < retainedCount; ++i) assert.deepEqual(creasedRing[2 * i], fineRing[2 * i]);
  const creasedMesh = makeBand(creasedRing);
  const creasedFindings = inspectHumanStageSection("isolatedLoft", creasedMesh.positions, creasedMesh.indices, sectionSpec, [retainedCount, fineCount]);
  assert.ok(creasedFindings.some(({ kind }) => kind === "extraShelf"), JSON.stringify(creasedFindings));

  // Inject a medial-plane crossing ONLY at an odd half-ray (index 1, between 0 deg and 8.57 deg).
  const crossedRing: AutoMovieVector3Tuple[] = fineRing.map(([x, y, z], i) =>
    i === 1 ? [CLEAR - 3, y, z] : [x, y, z],
  );
  for (let i: number = 0; i < retainedCount; ++i) assert.ok(crossedRing[2 * i]![0] >= CLEAR - 1e-6);
  assert.ok(crossedRing.some(([x]) => x < CLEAR));
});
