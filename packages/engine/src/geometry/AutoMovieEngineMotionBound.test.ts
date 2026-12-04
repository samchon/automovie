import { AutoMovieEngineMotionBound as Bound } from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectoryInterval,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolveContactEventsAffinePath,
  IAutoMovieResolveContactEventsPolynomialPath,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

const second = { start: 0, end: 1 };
const zero = { x: 0, y: 0, z: 0 };
const rotation = { ...zero, w: 1 };
type Path = IAutoMovieResolveContactEvents.IContinuousPath;

describe("motion bounds", () => {
  test("rounds chain speed upward and rejects mismatched or negative limits", () => {
    assert.equal(Bound.chainSpeed(1, [0.5], [2]), 2);
    assert.equal(Bound.chainSpeed(1, [2 ** -53], [1]), 1 + Number.EPSILON);
    assert.equal(Bound.chainSpeed(1, [], []), 1);
    assert.equal(Bound.chainSpeed(1, [0.5], []), undefined);
    assert.equal(Bound.chainSpeed(1, [-0.5], [2]), undefined);
  });

  test("retains exact late travel after a large prefix and stops at the first plateau", () => {
    const prepared = Bound.prepare([
      { start: 0, end: 1, speed: 2 ** 52 },
      { start: 1, end: 2, speed: 0.25 },
      { start: 2, end: 3, speed: 0 },
    ]);
    assert.ok(prepared.success);
    const last = prepared.value.prepareWindow({ start: 1, end: 2 });
    const plateau = prepared.value.prepareWindow({ start: 1, end: 3 });
    assert.ok(last.success && plateau.success);
    assert.equal(last.value.travel(1, 2), 0.25);
    assert.equal(last.value.speed, 0.25);
    assert.equal(last.value.advance(1, 0.25), 2);
    assert.equal(plateau.value.advance(1, 0.25), 2);
    assert.equal(plateau.value.advance(1, 0.5), Infinity);
    assert.equal(plateau.value.advance(1, Number.MIN_VALUE), undefined);
    assert.equal(last.value.travel(1, 3), undefined);
    assert.equal(Bound.nextGrid(last.value, [1, 2], 0, 0.25), 1);
    assert.equal(prepared.value.prepareWindow({ start: 2, end: 4 }).success, false);
    assert.equal(Bound.prepare([
      { start: 0, end: 1, speed: 1 }, { start: 2, end: 3, speed: 1 },
    ]).success, false);
  });
});

describe("affine sphere contact", () => {
  test("finds a crossing between playback frames and owns a rounded tangent", () => {
    const straight = bind(affine(-5, 10), affine(2)).first(second);
    assert.ok(straight.type === "hits");
    const hit = straight.hits[0]!;
    assert.equal(hit.contact, "crossing");
    near(hit.time, 0.6, 1e-9);
    near(hit.witness!.pointA.x, 1.5);
    near(hit.witness!.pointB.x, 1.5);

    const pass = bind(affine(-1, 100, 0.99), affine(0));
    const crossing = pass.first(second);
    assert.ok(crossing.type === "hits");
    near(crossing.time, (1 - Math.sqrt(1 - 0.99 ** 2)) / 100, 1e-9);
    assert.ok(pass.sample(0)!.lower > 0 && pass.sample(1 / 30)!.lower > 0);

    const grazing = bind(affine(-1, 100, 1), affine(0)).first({ start: 0, end: 0.01 });
    assert.ok(grazing.type === "hits");
    const tangent = grazing.hits[0]!;
    assert.equal(tangent.contact, "tangent");
    assert.ok(tangent.bracket.start < 0.01);
    assert.equal(tangent.bracket.end, 0.01);
    assert.ok(tangent.upper > 0);
  });

  test("assigns endpoint contact to terminal evaluation and respects each path's coverage", () => {
    const pair = Bound.timeOfImpact(sphere("a", 0.25, 0.5), sphere("b", 0.75));
    assert.ok(pair.success);
    // A's half turn sends its 0.5 m local offset backward. After one second
    // A is at x=1.5 and B is at x=2.5, so both supports are x=1.75.
    const moving: IAutoMovieResolveContactEventsAffinePath = {
      ...affine(1, 1),
      origin: { ...pose(1), rotation: { x: 0, y: 1, z: 0, w: 0 } },
    };
    const fixed = { ...affine(2.5), interval: { start: 0.25, end: 2 } };
    const prepared = pair.value.preparePaths(moving, fixed);
    assert.ok(prepared.success);
    assert.equal(prepared.value.first({ start: 0.25, end: 1 }).type, "clear");
    assert.equal(prepared.value.sample(0), undefined);
    const closing = prepared.value.terminal(1);
    assert.ok(closing.type === "hits");
    assert.equal(closing.hits[0]!.contact, "terminal-touch");
    assert.equal(closing.hits[0]!.time, 1);
    assert.deepEqual(closing.hits[0]!.witness?.pointA, { x: 1.75, y: 0, z: 0 });
    assert.deepEqual(closing.hits[0]!.witness?.pointB, { x: 1.75, y: 0, z: 0 });
    assert.deepEqual(closing.hits[0]!.witness?.normal, { x: 1, y: 0, z: 0 });
    const prefix = pair.value.preparePaths({ ...moving, velocity: zero }, fixed);
    assert.ok(prefix.success);
    const past = prefix.value.first({ start: 0.5, end: 1.5 });
    assert.ok(past.type === "unresolved");
    assert.equal(past.issues[0]?.reason, "coverage");
    assert.deepEqual(past.issues[0]?.window, { start: 1, end: 1.5 });
    assert.equal(prefix.value.sample(1.5), undefined);
    assert.equal(prepared.value.first({ start: 1, end: 0 }).type, "times");

    const coincident = pair.value.preparePaths(moving, { ...fixed, origin: pose(1) });
    assert.ok(coincident.success);
    const overlap = coincident.value.first({ start: 0.5, end: 1 });
    assert.ok(overlap.type === "hits");
    assert.equal(overlap.hits[0]!.contact, "initial-overlap");
    near(overlap.hits[0]!.lower, -1);
    near(overlap.hits[0]!.upper, -1);
    assert.equal(overlap.hits[0]!.witness, undefined);
    const departing = bind(affine(0), affine(1, 1)).first(second);
    assert.ok(departing.type === "hits");
    assert.equal(departing.hits[0]!.contact, "initial-touch");
  });
});

describe("bounded rigid contact", () => {
  test("reports an uncertified prefix or exhausted work rather than reporting a later contact", () => {
    let reads = 0;
    const stationary = bind(affine(0), {
      type: "rigid",
      speed: [{ ...second, speed: 1 }],
      at: () => { reads++; return pose(1 + 2 ** -10); },
    });
    const result = stationary.first(second);
    assert.ok(result.type === "unresolved");
    assert.equal(result.issues[0]?.reason, "budget");
    assert.equal(reads, 64);
    assert.equal(stationary.first({ start: 0, end: 2 ** -11 }).type, "clear");
    const late = bind(affine(0), {
      type: "rigid",
      speed: [{ ...second, speed: 1 }],
      at: (t) => pose(1 + 2 ** -14 - Math.max(0, t - 0.25)),
    });
    assert.ok(late.sample(0.5)!.upper < 0);
    const unknown = late.first(second, 1e-7);
    assert.ok(unknown.type === "unresolved");
    assert.equal(unknown.issues[0]?.reason, "budget");
    assert.ok(unknown.issues[0]!.window.start < 0.25);
  });

  test("certifies a subframe crossing and separates a terminal-only contact", () => {
    const centre = 13 / 64;
    const lateral = 15 / 16;
    const speed = 128;
    const subgrid = bind(affine(0), {
      type: "rigid", speed: [{ ...second, speed }],
      at: (t) => pose(speed * (t - centre), lateral),
    });
    const expected = centre - Math.sqrt(1 - lateral ** 2) / speed;
    const entry = subgrid.first(second, 1e-7);
    assert.ok(entry.type === "hits");
    const hit = entry.hits[0]!;
    assert.equal(hit.contact, "crossing");
    assert.ok(hit.bracket.start <= expected && expected <= hit.bracket.end);
    assert.ok(hit.bracket.end - hit.bracket.start <= 1e-7 && hit.upper <= 0);
    assert.ok(subgrid.sample(6 / 30)!.lower > 0 && subgrid.sample(7 / 30)!.lower > 0);
    assert.equal(subgrid.first({ start: 0, end: 1 / 8 }, 1e-7).type, "clear");
    const beyond = subgrid.first({ start: 3 / 4, end: 5 / 4 }, 1e-7);
    assert.ok(beyond.type === "unresolved");
    assert.equal(beyond.issues[0]?.reason, "coverage");
    assert.equal(beyond.issues[0]?.window.start, 1);
    const closing = bind(affine(0), {
      type: "rigid", speed: [{ ...second, speed: 1 }],
      at: (t) => pose(2 - t),
    });
    assert.equal(closing.first(second, Infinity).type, "times");
    assert.equal(closing.first(second, 1e-7).type, "clear");
    const terminal = closing.terminal(1);
    assert.ok(terminal.type === "hits");
    assert.equal(terminal.hits[0]!.contact, "terminal-touch");
  });
});

describe("Hermite sphere contact", () => {
  test("reads an earlier root after a later root and assigns the seam to the terminal sample", () => {
    // The signed axial gap is (1/4 - t)(1/2 - t)(3/4 - t).
    const read = bind(hermite(cell(0, 1, 35 / 32, 29 / 32, -11 / 16, -11 / 16)), affine(0));
    const later = read.first({ start: 5 / 8, end: 1 });
    assert.ok(later.type === "hits");
    assert.equal(later.time, 3 / 4);
    const earlier = read.first(second);
    assert.ok(earlier.type === "hits");
    const entry = earlier.hits[0]!;
    assert.equal(entry.contact, "crossing");
    assert.deepEqual(entry.bracket, { start: 1 / 4, end: 1 / 4 });
    near(entry.witness!.pointA.x, 0.5);
    near(entry.witness!.pointB.x, 0.5);
    near(read.sample(3 / 8)!.upper, -3 / 512);
    assert.equal(read.first({ start: 0, end: 1 / 4 }).type, "clear");
    const closing = read.terminal(1 / 4);
    assert.ok(closing.type === "hits");
    assert.equal(closing.hits[0]!.contact, "terminal-touch");
  });

  test("encloses a nonrepresentable tangent and reports two roots in the same time quantum", () => {
    const tangent = bind(hermite(cell(0, 1, -1, 2, 3, 3, 1)), affine(0));
    const rounded = 1 / 3;
    const next = rounded + 2 ** -54;
    assert.equal(tangent.first({ start: 0, end: rounded }).type, "clear");
    const result = tangent.first({ start: 0, end: next });
    assert.ok(result.type === "hits");
    assert.equal(result.hits[0]!.contact, "tangent");
    assert.deepEqual(result.hits[0]!.bracket, { start: rounded, end: next });
    assert.equal(tangent.terminal(next).type, "clear");
    const start = 2 ** 53;
    const end = start + 2;
    const adjacent = bind(
      hermite(cell(start, end, 3 / 16, 3 / 16, -0.5, 0.5, 1)),
      { ...affine(0), interval: { start, end } },
    );
    const indistinguishable = adjacent.first({ start, end });
    assert.ok(indistinguishable.type === "unresolved");
    assert.equal(indistinguishable.issues[0]?.reason, "resolution");
    assert.deepEqual(indistinguishable.issues[0]?.window, { start, end });
  });

  test("distinguishes a touching and a holding right-hand cell at a shared knot", () => {
    const range = { start: 0, end: 2 };
    const path = bind(
      hermite(cell(0, 1.5, 4, 1, -2, -2), cell(1.5, 2, 1, 0, -2, -2)),
      hermite(cell(0, 1, 0, 1, 1, 1), cell(1, 2, 1, -2, -3, -3)),
    );
    const result = path.first(range);
    assert.ok(result.type === "hits");
    assert.equal(result.time, 1);
    assert.equal(result.hits[0]!.contact, "tangent");
    const from = path.first({ start: 1, end: 2 });
    assert.ok(from.type === "hits");
    assert.equal(from.hits[0]!.contact, "initial-touch");
    const holds = bind(
      hermite(cell(0, 1, 2, 1, -1, -1), cell(1, 2, 1, 1, 0, 0)),
      { ...affine(0), interval: range },
    ).first(range);
    assert.ok(holds.type === "hits");
    assert.equal(holds.time, 1);
    assert.equal(holds.hits[0]!.contact, "touch");
  });

  test("refuses gaps, discontinuities, wrong derivative widths and opaque rigid pairing", () => {
    const geometry = Bound.timeOfImpact(sphere("a"), sphere("b"));
    assert.ok(geometry.success);
    const first = cell(0, 1, 2, 2, 0, 0);
    for (const path of [
      hermite(), hermite({ ...first, end: 0 }), hermite(first, cell(2, 3, 2, 2, 0, 0)),
      hermite(first, cell(1, 2, 3, 2, 0, 0)), hermite({ ...first, first: [0, 0] }),
      { ...hermite(first), rotation: { ...zero, w: 0 } },
    ]) {
      const result = geometry.value.preparePaths(path, affine(0));
      assert.ok(!result.success);
      assert.equal(result.type, "path");
    }
    const mixed = geometry.value.preparePaths(hermite(first), {
      type: "rigid", speed: [{ ...second, speed: 0 }], at: () => pose(0),
    });
    assert.ok(!mixed.success && mixed.type === "path");
    assert.equal(mixed.axis, "b");
  });
});

function sphere(id: string, radius: number = 0.5, x: number = 0): IAutoMoviePhysicalShapeSphere {
  return { id, kind: "sphere", material: "solid", radius, transform: pose(x) };
}

function pose(x: number, y: number = 0): IAutoMovieRigidTransform {
  return { position: { x, y, z: 0 }, rotation };
}

function affine(x: number, speed: number = 0, y: number = 0): IAutoMovieResolveContactEventsAffinePath {
  return { type: "affine", interval: second, origin: pose(x, y), velocity: { x: speed, y: 0, z: 0 } };
}

function bind(first: Path, second: Path): Bound.IImpact {
  const geometry = Bound.timeOfImpact(sphere("a"), sphere("b"));
  assert.ok(geometry.success);
  const read = geometry.value.preparePaths(first, second);
  assert.ok(read.success);
  return read.value;
}

function hermite(...intervals: IAutoMovieMotionTrajectoryInterval[]): IAutoMovieResolveContactEventsPolynomialPath {
  return { type: "polynomial-translation", rotation, intervals };
}

function cell(start: number, end: number, from: number, to: number, entry: number, exit: number, y: number = 0): IAutoMovieMotionTrajectoryInterval {
  return {
    start, end, startState: [from, y, 0], endState: [to, y, 0],
    first: [entry, 0, 0], last: [exit, 0, 0],
  };
}

function near(actual: number, expected: number, tolerance: number = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `Expected ${actual} within ${tolerance} of ${expected}.`);
}
