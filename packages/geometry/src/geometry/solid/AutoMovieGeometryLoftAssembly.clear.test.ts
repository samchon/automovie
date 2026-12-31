import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryLoftAssembly } from "./AutoMovieGeometryLoftAssembly";

const { cos, hypot, sin } = AutoMovieGeometryMath;

const MIDDLE: AutoMovieGeometryLoftAssembly.IPlane = { point: [0, 0, 0], normal: [1, 0, 0] };
const at = (x: number): AutoMovieGeometryLoftAssembly.IPlace => ({ origin: [x, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] });

/** A ball. More sketches and points make the boxes of its rings tighter. */
const ball = ([x, y, z]: AutoMovieVector3Tuple, radius: number, detail: number = 0.25, density: number = 1): AutoMovieGeometryLoftAssembly.ISketch => ({
  detail, start: [x, y - radius, z], end: [x, y + radius, z],
  rows: Array.from({ length: 12 * density - 1 }, (_, i) => Array.from({ length: 16 * density }, (__, j): AutoMovieVector3Tuple => {
    const [level, turn]: [number, number] = [Math.PI * (i + 1) / (12 * density), Math.PI * j / (8 * density)];
    return [x + radius * sin(level) * cos(turn), y - radius * cos(level), z + radius * sin(level) * sin(turn)];
  })),
});

const part = (name: string, sketch: AutoMovieGeometryLoftAssembly.ISketch, ...places: AutoMovieGeometryLoftAssembly.IPlace[]): AutoMovieGeometryLoftAssembly.IPart =>
  ({ type: "part", name, sketch, places });

test("whole lines use the placement once without settling any joins and keep the same walls after a field read", () => {
  const point: AutoMovieVector3Tuple = [0, 0.13, 0.17];
  const axis: AutoMovieVector3Tuple = [1, 0, 0];
  for (const count of [2, 4]) {
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = ball([0, 0, 0], 2);
    let origins: number = 0;
    const places: AutoMovieGeometryLoftAssembly.IPlace[] = Array.from({ length: count }, (_, i) => {
      const frame: AutoMovieGeometryLoftAssembly.IPlace = at(6 * i);
      return { axes: frame.axes, get origin() { ++origins; return frame.origin; } };
    });
    const tree: AutoMovieGeometryLoftAssembly.INode = {
      type: "difference", radius: 0.25, children: [
        part("body", sketch, ...places), part("hole", ball([0, 0, 0], 1)),
      ],
    };
    const reader = AutoMovieGeometryLoftAssembly.prepareProjection(tree);
    assert.equal(origins, 0);
    const line: AutoMovieGeometryLoftAssembly.IProjection = reader.project(point, axis);
    assert.ok(origins <= count);
    assert.equal(line.ambiguous, false);
    assert.deepEqual(line.boundaries.map(({ part, exit, cut }) => [part, exit, cut]), [
      ["body", false, false], ["hole", true, true], ["hole", false, true], ["body", true, false],
      ...places.slice(1).flatMap(() => [["body", false, false], ["body", true, false]]),
    ]);
    const first = reader(point);
    assert.ok(origins > count);
    const after: number = origins;
    assert.deepEqual(reader.project(point, axis), line);
    assert.ok(origins - after <= count);
    origins = 0;
    const control = AutoMovieGeometryLoftAssembly.prepareField(tree);
    assert.ok(origins > count);
    assert.deepEqual(first, control(point));
    const reversed = AutoMovieGeometryLoftAssembly.prepareProjection(tree);
    assert.deepEqual(reversed(point), first);
    assert.deepEqual(reversed.project(point, axis), line);
  }
});

/** The middle of a ball, and places inside it and on its rim. */
const listPlaces = ([x, y, z]: AutoMovieVector3Tuple, reach: number): AutoMovieVector3Tuple[] =>
  [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].flatMap((c) => [0.4, 1].map((share): AutoMovieVector3Tuple => {
    const size: number = share * reach / (hypot(a, b, c) || 1);
    return [x + size * a, y + size * b, z + size * c];
  }))));

/** Require a clear answer that has the same bits as the whole field all over the ball. */
function assertClear(tree: AutoMovieGeometryLoftAssembly.INode, origin: AutoMovieVector3Tuple, reach: number, owner: string): void {
  const alone = AutoMovieGeometryLoftAssembly.prepareProjection(tree).clear(origin, reach, owner);
  assert.ok(alone, `${owner} at ${origin}`);
  const whole = AutoMovieGeometryLoftAssembly.prepareField(tree);
  for (const point of listPlaces(origin, reach)) assert.deepEqual(alone(point), whole(point));
}

const assertRefused = (tree: AutoMovieGeometryLoftAssembly.INode, origin: AutoMovieVector3Tuple, reach: number, owner: string): void =>
  assert.equal(AutoMovieGeometryLoftAssembly.prepareProjection(tree).clear(origin, reach, owner), undefined);

test("a clear ball reads as the whole field does, on both sides of a mirror", () => {
  const across: AutoMovieGeometryLoftAssembly.IPlace = AutoMovieGeometryLoftAssembly.reflection(MIDDLE);
  const tree: AutoMovieGeometryLoftAssembly.INode = { type: "union", radius: 0.5, children: [
    part("low", ball([10, 0, 0], 2), at(0), across), part("high", ball([10, 6, 0], 2), at(0), across),
  ] };
  const [reader, whole] = [AutoMovieGeometryLoftAssembly.prepareProjection(tree, MIDDLE), AutoMovieGeometryLoftAssembly.prepareField(tree, MIDDLE)];
  for (const side of [1, -1]) {
    const origin: AutoMovieVector3Tuple = [12 * side, 0.1, 0.07];
    const alone = reader.clear(origin, 0.2, "low");
    assert.ok(alone);
    for (const point of listPlaces(origin, 0.2)) assert.deepEqual(alone(point), whole(point));
    // The whole line passes both places of the ball, and the clear one passes its own alone.
    const [own, all] = [alone.project(origin, [1, 0, 0]), reader.project(origin, [1, 0, 0])];
    assert.equal(all.boundaries.length, 4);
    assert.deepEqual(own.boundaries, side > 0 ? all.boundaries.slice(2) : all.boundaries.slice(0, 2));
  }
});

test("a ball beside another part, a cut or a gap that skins fill gets no answer, and the far side of the same part does", () => {
  const owner = (detail?: number): AutoMovieGeometryLoftAssembly.IPart => part("own", ball([0, 0, 0], 2, detail));
  const beside = (x: number, detail?: number): AutoMovieGeometryLoftAssembly.INode =>
    ({ type: "union", radius: 0, children: [owner(detail), part("other", ball([x, 0, 0], 2, detail))] });
  const twice: AutoMovieGeometryLoftAssembly.INode = part("own", ball([0, 0, 0], 2), at(0), at(4.5));
  // Contact, overlap and a second place of the same part.
  for (const tree of [beside(4), beside(3), twice]) {
    assertRefused(tree, [2, 0, 0], 0.1, "own");
    assertClear(tree, [-2, 0, 0], 0.1, "own");
  }
  assertClear(twice, [6.5, 0, 0], 0.1, "own");
  // Coarse cells fill this gap, and fine ones keep it.
  assert.ok(AutoMovieGeometryLoftAssembly.prepareField(beside(5.5, 1))([2, 0, 0]).distance < -0.1);
  assertRefused(beside(5.5, 1), [2, 0, 0], 0.01, "own");
  assertClear(beside(5.5), [2, 0, 0], 0.01, "own");

  const cut: AutoMovieGeometryLoftAssembly.INode = { type: "difference", radius: 0.3, children: [
    part("body", ball([0, 0, 0], 5)), part("cutter", ball([5, 0, 0], 2)),
  ] };
  assertRefused(cut, [5 * cos(0.5), 5 * sin(0.5), 0], 0.1, "body");
  assertRefused(cut, [3, 0, 0], 0.1, "cutter");
  assertClear(cut, [-5, 0, 0], 0.1, "body");
});

test("a part behind the first child of a cutter only makes the cut smaller and refuses nothing", () => {
  assertClear({ type: "difference", radius: 0.3, children: [
    part("body", ball([0, 0, 0], 5)),
    { type: "difference", radius: 0.3, children: [part("cutter", ball([20, 0, 0], 2)), part("plug", ball([5, 0, 0], 2))] },
  ] }, [5, 0, 0], 0.1, "body");
});

test("parts that each stand clear of a join refuse the ball where their own round brings them within it", () => {
  // Two balls seen from the place under a right angle. Their round of width two brings them a third nearer.
  const pair = (far: number): AutoMovieGeometryLoftAssembly.INode => {
    const aside: number = (far + 2) / Math.sqrt(2);
    return { type: "union", radius: 1, children: [
      part("own", ball([0, 0, 0], 2)),
      { type: "union", radius: 2, children: [
        part("left", ball([2 + aside, aside, 0], 2, 0.25, 4)), part("right", ball([2 + aside, -aside, 0], 2, 0.25, 4)),
      ] },
    ] };
  };
  const place: AutoMovieVector3Tuple = [2, 0, 0];
  const alone: number = AutoMovieGeometryLoftAssembly.prepareField(part("own", ball([0, 0, 0], 2)))(place).distance;
  assert.ok(alone - AutoMovieGeometryLoftAssembly.prepareField(pair(1.2))(place).distance > 1e-5);
  assertRefused(pair(1.2), place, 0, "own");
  assertClear(pair(2.5), place, 0, "own");
});

test("a reach without a limit is clear only for a part that stands alone, and a negative one is refused", () => {
  const lone: AutoMovieGeometryLoftAssembly.INode = part("own", ball([0, 0, 0], 2));
  const pair: AutoMovieGeometryLoftAssembly.INode = { type: "union", radius: 0, children: [lone, part("other", ball([9, 0, 0], 2))] };
  assert.ok(AutoMovieGeometryLoftAssembly.prepareProjection(lone).clear([1, 0, 0], Infinity, "own"));
  assertRefused(pair, [1, 0, 0], Infinity, "own");
  assertRefused(pair, [1, 0, 0], 0, "unknown");
  assert.throws(() => AutoMovieGeometryLoftAssembly.prepareProjection(lone).clear([1, 0, 0], -1e-9, "own"), RangeError);
});

test("a refusal lofts nothing, a clear ball lofts its owner alone, and the order of calls changes no answer", () => {
  const place: AutoMovieVector3Tuple = [-2, 0, 0];
  const prepare = () => {
    const reads: { own: number; other: number } = { own: 0, other: 0 };
    // Only the loft of a sketch asks for its detail once the tree is arranged.
    const counted = (name: "own" | "other", x: number): AutoMovieGeometryLoftAssembly.IPart => {
      const sketch: AutoMovieGeometryLoftAssembly.ISketch = ball([x, 0, 0], 2);
      return part(name, { ...sketch, get detail() {
        ++reads[name];
        return sketch.detail;
      } });
    };
    const reader = AutoMovieGeometryLoftAssembly.prepareProjection({ type: "union", radius: 0, children: [counted("own", 0), counted("other", 9)] });
    reads.own = 0;
    reads.other = 0;
    return { reads, reader };
  };

  const first = prepare();
  assert.equal(first.reader.clear(place, Infinity, "own"), undefined);
  assert.deepEqual(first.reads, { own: 0, other: 0 });
  const early = first.reader.clear(place, 0.1, "own")!(place);
  const loft: number = first.reads.own;
  assert.ok(loft > 0);
  assert.equal(first.reads.other, 0);
  first.reader.clear(place, 0.1, "own")!(place);
  assert.deepEqual(first.reads, { own: loft, other: 0 });
  const whole = first.reader(place);
  assert.deepEqual(first.reads, { own: loft, other: loft });

  const last = prepare();
  assert.deepEqual(last.reader(place), whole);
  assert.deepEqual(last.reads, { own: loft, other: loft });
  assert.deepEqual(last.reader.clear(place, 0.1, "own")!(place), early);
  assert.deepEqual(last.reads, { own: loft, other: loft });
});
