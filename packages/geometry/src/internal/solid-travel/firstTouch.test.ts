import type {
  IAutoMovieCompilerEnvironment, IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest, IAutoMovieQuaternion, IAutoMovieRigSolid, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { MOTION_KEY_ZERO } from "../exact-polynomials/motionKeyFraction";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import type { ITravelEntry } from "./ITravelEntry";
import type { ITraveller } from "./ITraveller";
import { compareEntries } from "./compareEntries";
import { firstTouch } from "./firstTouch";
import { linearSphereEntry } from "./linearSphereEntry";
import { prepareTraveller } from "./prepareTraveller";
import { readTravelWitness } from "./readTravelWitness";
import { solidFrame } from "./solidFrame";
import { squaredSurfaceGap } from "./squaredSurfaceGap";
import { surfaceEntry } from "./surfaceEntry";

type Traveller = IAutoMovieCompilerEnvironment.ITraveller;
type Stop = readonly [time: number, position: IAutoMovieVector3, rotation?: IAutoMovieQuaternion];

const MARGIN: number = 0.001;
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const base = (id: string, position: IAutoMovieVector3 = at(0, 0, 0)) => ({ id, material: "wood", transform: { position, rotation: STILL } });
const box = (id: string, half: IAutoMovieVector3, position?: IAutoMovieVector3): IAutoMovieRigSolid =>
  ({ ...base(id, position), kind: "box", halfExtents: half });
const ball = (id: string, radius: number, position?: IAutoMovieVector3): IAutoMovieRigSolid =>
  ({ ...base(id, position), kind: "sphere", radius });
const goes = (id: string, solids: readonly IAutoMovieRigSolid[], ...stops: readonly Stop[]): Traveller =>
  ({ id, solids, stops: stops.map(([time, position, rotation = STILL]) => ({ time, place: { position, rotation } })) });

/** The touch of a request in which nothing may be told. */
function touch(body: Traveller, others: readonly Traveller[]): IAutoMovieCompilerEnvironment.ITouch | null {
  return firstTouch({ body, others }, (fault) => { throw fault; });
}

/** Count units of the smallest subnormal directly from the binary64 encoding. */
function ticks(value: number): bigint {
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, Math.abs(value));
  const bits: bigint = view.getBigUint64(0);
  const exponent: bigint = bits >> 52n;
  const unit: bigint = 1n << 52n;
  const count: bigint = exponent === 0n ? bits : (unit + bits % unit) << (exponent - 1n);
  return value < 0 ? -count : count;
}

/** All the seconds and margins used by this oracle are positive. */
function previous(value: number): number {
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value);
  view.setBigUint64(0, view.getBigUint64(0) - 1n);
  return view.getFloat64(0);
}

test("interior margin crossing has the first readable strict gap even away from the midpoint", (): void => {
  const height: number = 1.00099999;
  const body: Traveller = goes("fixed", [ball("own", 0.5)], [0, at(0, 0, 0)]);
  const unit: bigint = ticks(1);
  // The rounded gap must be below the margin too. Its lower rounding boundary
  // is halfway to the preceding float. This margin has an even significand.
  const boundary: bigint = (2n * unit + ticks(MARGIN) + ticks(previous(MARGIN))) * unit;
  for (const [from, to] of [[-0.0005, 0.0005], [-0.00025, 0.00075]] as const) {
    const moving: Traveller = goes("pass", [ball("other", 0.5)],
      [0, at(from, height, 0)], [1, at(to, height, 0)]);
    function readable(time: number): boolean {
      const x: bigint = ticks(from) * unit + (ticks(to) - ticks(from)) * ticks(time);
      const y: bigint = ticks(height) * unit;
      return 4n * (x * x + y * y) < boundary * boundary;
    }
    assert.equal(readable(0), false);
    assert.equal(readable(1), false);
    assert.equal(readable(0.5), from === -0.0005);
    const found: IAutoMovieCompilerEnvironment.ITouch | null = touch(body, [moving]);
    assert.ok(found && found.time > 0 && found.gap > 0 && found.gap < MARGIN);
    assert.ok(readable(found.time));
    assert.equal(readable(previous(found.time)), false);
    const x: number = from + (to - from) * found.time;
    // The normal and point belong to the moving ball at the returned time.
    const distance: number = Math.sqrt(x * x + height * height);
    assert.ok(Math.abs(found.normal.x - x / distance) <= 4 * Number.EPSILON);
    assert.ok(Math.abs(found.normal.y - height / distance) <= 4 * Number.EPSILON);
    assert.ok(Math.abs(found.at.x - (x - 0.5 * found.normal.x)) <= 4 * Number.EPSILON);
    assert.ok(Math.abs(found.at.y - (height - 0.5 * found.normal.y)) <= 4 * Number.EPSILON);
  }
});

test("interior margin crossing distinguishes tangency and its two neighbours", (): void => {
  const margin: number = 1 / 1024;
  const body: Traveller = goes("still", [ball("own", 0.5)], [0, at(0, 0, 0)]);
  for (const delta of [-Number.EPSILON, 0, Number.EPSILON]) {
    const y: number = 1 + margin + delta;
    for (const run of [0, 1]) {
      const other: Traveller = goes("pass", [ball("rim", 0.5)],
        [0, at(-run, y, 0)], [1, at(run, y, 0)]);
      const found: IAutoMovieCompilerEnvironment.ITouch | null =
        firstTouch({ body, others: [other], margin }, (fault) => { throw fault; });
      if (delta < 0) assert.ok(found && found.gap < margin && found.time <= 0.5);
      else assert.equal(found, null);
    }
  }
});

test("interior margin crossing distinguishes a reversal at equality from entry after a negative stop", (): void => {
  const margin: number = 1 / 1024;
  const fixed: Traveller = goes("fixed", [ball("own", 0.5)], [-2, at(0, 0, 0)]);
  const ask = (end: number): IAutoMovieCompilerEnvironment.ITouch | null => {
    const moving: Traveller = goes("ball", [ball("other", 0.5)],
      [-2, at(2 + margin, 0, 0)], [-1, at(1 + margin, 0, 0)], [0, at(end, 0, 0)]);
    return firstTouch({ body: fixed, others: [moving], margin }, (fault) => { throw fault; });
  };
  assert.equal(ask(2 + margin), null);
  assert.equal(ask(1 + margin), null);
  const found: IAutoMovieCompilerEnvironment.ITouch | null = ask(margin);
  assert.ok(found && found.time === -previous(1));
  assert.equal(found.gap, margin - Number.EPSILON / 2);
  assert.equal(found.normal.x, 1);
});

test("interior margin crossing orders real entries before equal reported seconds", (): void => {
  const start: number = 9_007_199_254_740_992;
  const body: Traveller = goes("still", [ball("own", 0.5)], [start, at(0, 0, 0)]);
  const pass = (id: string, x: number): Traveller => goes(id, [ball("rim", 0.5)],
    [start, at(x, 0, 0)], [start + 2, at(0.5, 0, 0)]);
  const early: Traveller = pass("early", 1.5);
  const tie: Traveller = pass("tie", 1.5);
  const later: Traveller = pass("later", 2);
  assert.equal(touch(body, [later, early, tie])?.id, "early");
  assert.equal(touch(body, [later, tie, early])?.id, "tie");
});

test("interior margin crossing preserves the declaration order of coincident box sweeps", (): void => {
  const half = at(0.5, 0.25, 0.125);
  const body = goes("wall", [box("wall", half)], [0, at(0, 0, 0)]);
  const pass = (id: string): Traveller => goes(id, [box(id, half)],
    [0, at(1.5, 0, 0)], [1, at(0.5, 0, 0)]);
  for (const [first, second] of [["left", "right"], ["right", "left"]] as const) {
    const hit = touch(body, [pass(first), pass(second)]);
    assert.ok(hit && hit.id === first && hit.solid === first);
    assert.ok(hit.gap < MARGIN && 0.5 - previous(hit.time) >= MARGIN);
  }
});

test("interior margin crossing preserves both solid ordinals at a simultaneous entry", (): void => {
  const upper: IAutoMovieRigSolid = ball("upper", 0.5, at(0, 0.25, 0));
  const lower: IAutoMovieRigSolid = ball("lower", 0.5, at(0, -0.25, 0));
  const duplicate: IAutoMovieRigSolid = ball("duplicate", 0.5, at(0, 0.25, 0));
  for (const own of [[upper, lower], [lower, upper]]) {
    const body: Traveller = goes("one", own, [0, at(0, 0, 0)]);
    for (const other of [[lower, duplicate, upper], [lower, upper, duplicate]]) {
      const target: Traveller = goes("two", other, [0, at(2, 0, 0)], [1, at(0, 0, 0)]);
      const hit: IAutoMovieCompilerEnvironment.ITouch | null = touch(body, [target]);
      assert.ok(hit && hit.gap > 0 && hit.gap < MARGIN);
      assert.equal(hit.own, own[0]!.id);
      assert.equal(hit.solid, own[0] === lower ? "lower" : other[1]!.id);
      assert.equal(hit.at.y, own[0] === lower ? -0.25 : 0.25);
      assert.equal(hit.normal.x, 1);
    }
  }
});

test("interior margin crossing reports a lost earlier interval beside the next readable public touch", (): void => {
  const context: Pick<IAutoMovieCompilerQueryContext, "service"> = {
    service: (_name, run, input) => run(input),
  };
  const request: Pick<IAutoMovieCompilerRequest, "run"> = {
    run: (_site, operation) => operation(context as IAutoMovieCompilerQueryContext),
  };
  const environment: IAutoMovieCompilerEnvironment = AutoMovieGeometryEnvironment.install({
    register: (definition) => definition.execute,
  })(request as IAutoMovieCompilerRequest);
  const start: number = 9_007_199_254_740_992;
  const result: ReturnType<IAutoMovieCompilerEnvironment["firstTouch"]> = environment.firstTouch({
    body: goes("fixed", [ball("own", 0.5)], [start, at(0, 0, 0)]),
    others: [
      goes("lost", [ball("fast", 0.5)], [start, at(-2, 0, 0)], [start + 2, at(2, 0, 0)]),
      goes("later", [ball("slow", 0.5)], [start + 2, at(2, 0, 0)], [start + 4, at(0.5, 0, 0)]),
    ],
  });
  assert.equal(result.success, false);
  assert.equal(result.value?.id, "later");
  assert.equal(result.value?.time, start + 4);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["others", 0, "solids", 0]]);
  const reason: string = result.errors[0]!.reason;
  for (const word of ["lost", "fast", String(start), String(start + 2)])
    assert.ok(reason.includes(word), reason);
});

test("interior margin crossing drops only unresolved intervals proven later than the winner", (): void => {
  const start: number = 9_007_199_254_740_992;
  const body: Traveller = goes("still", [ball("own", 0.5)], [start, at(0, 0, 0)]);
  const first: Traveller = goes("early", [ball("slow", 0.5)],
    [start, at(1.125, 0, 0)], [start + 2, at(0.125, 0, 0)]);
  const later: Traveller = goes("later", [ball("fast", 0.5)],
    [start, at(-2, 0, 0)], [start + 2, at(2, 0, 0)]);
  // Both entries have the same bounding ticks. The slow approach
  // enters first. Only its interval contains a representable witness.
  for (const others of [[first, later], [later, first]]) {
    const found: IAutoMovieCompilerEnvironment.ITouch | null = touch(body, others);
    assert.ok(found && found.id === "early" && found.time === start + 2);
  }
});

test("interior margin crossing keeps a later short pulse in a pace with an unreadable prefix", (): void => {
  const start: number = 9_007_199_254_740_992;
  const walls: IAutoMovieRigSolid = {
    ...base("walls"), kind: "mesh", closed: false,
    positions: Float64Array.from([1, 10].flatMap((x) => [x, -1, -1, x, 1, -1, x, 0, 1])),
    indices: Uint32Array.of(0, 1, 2, 3, 4, 5),
  };
  const faults: string[] = [];
  // Ticks are two seconds apart. The first wall falls between ticks,
  // the second at a tick away from the midpoint of the remaining pace.
  const hit = firstTouch({
    body: goes("probe", [ball("probe", 0.125)], [start, at(0, 0, 0)], [start + 32, at(32, 0, 0)]),
    others: [goes("deck", [walls], [start, at(0, 0, 0)])],
  }, ({ message }) => { faults.push(message); });
  assert.equal(faults.length, 1);
  assert.match(faults[0]!, /walls.*unresolved/);
  assert.ok(hit && hit.time === start + 10 && hit.gap < 0);
});

test("interior margin crossing chooses the shorter arc across a cancelling half turn", (): void => {
  const origin = at(0, 0, 0);
  const start = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
  const end = { x: 0.5, y: -0.5, z: -0.5, w: 0.5 - Number.EPSILON / 4 };
  // The exact dot is negative. Adding the two positive products first
  // rounds it to zero and takes the tip through +x instead of -x.
  const arm = goes("arm", [ball("tip", 0.125, at(1, 0, 0))], [0, origin, start], [1, origin, end]);
  const pin = (x: number): Traveller => goes(String(x), [ball("pin", 0.125)], [0, at(x, 0, 0)]);
  const hit = touch(arm, [pin(1), pin(-1)]);
  assert.ok(hit && hit.id === "-1" && hit.time > 1 / 3 && hit.time < 0.5);
  assert.equal(touch(arm, [pin(1)]), null);
});

test("interior margin crossing keeps an offset sphere on its rotating arc", (): void => {
  const origin: IAutoMovieVector3 = at(0, 0, 0);
  const mover: Traveller = goes("arm", [ball("tip", 0.125, at(1, 0, 0))],
    [0, origin], [1, origin, { x: 0, y: 0, z: 1, w: 0 }]);
  const middle: Traveller = goes("axis", [ball("shaft", 0.125)], [0, origin]);
  const side: Traveller = goes("side", [ball("pin", 0.125)], [0, at(0, 1, 0)]);
  // The chord goes through the axis, but the orbit stays a metre away.
  assert.equal(touch(mover, [middle]), null);
  const hit: IAutoMovieCompilerEnvironment.ITouch | null = touch(mover, [middle, side]);
  assert.ok(hit && hit.id === "side" && hit.gap < MARGIN);
  // At 60 degrees the chord to the pin is longer than 0.5 m. At
  // 90 degrees the two centres coincide.
  assert.ok(hit.time > 1 / 3 && hit.time < 0.5);
  assert.ok(hit.normal.x < 0 && hit.normal.y > 0);
});

test("interior margin crossing clips both stop sequences and keeps a subnormal witness", (): void => {
  const body: Traveller = goes("one", [ball("a", 0.5)], [-2, at(-4, 0, 0)], [1, at(-1, 0, 0)]);
  const other: Traveller = goes("two", [ball("b", 0.5)],
    [-1, at(5, 0, 0)], [0, at(3, 0, 0)], [3, at(0, 0, 0)]);
  // From second 1 on the first body rests at -1. The gap is 3 - time.
  const margin: number = 1 / 1024;
  const hit: IAutoMovieCompilerEnvironment.ITouch | null =
    firstTouch({ body, others: [other], margin }, (fault) => { throw fault; });
  assert.ok(hit && previous(hit.time) === 3 - margin);
  assert.equal(hit.gap, 3 - hit.time);
  const tiny: number = Number.MIN_VALUE;
  const fixed: Traveller = goes("fixed", [ball("a", tiny)], [-0, at(0, 0, 0)]);
  const approaching: Traveller = goes("moving", [ball("b", tiny)],
    [0, at(4 * tiny, 0, 0)], [2 * tiny, at(2 * tiny, 0, 0)]);
  const small: IAutoMovieCompilerEnvironment.ITouch | null =
    firstTouch({ body: fixed, others: [approaching], margin: tiny }, (fault) => { throw fault; });
  assert.ok(small && small.time === 2 * tiny && small.gap === 0);
  assert.equal(small.at.x, tiny);
  assert.equal(small.normal.x, 1);
});

test("interior margin crossing keeps diagnostics from excluded and unreadable solids in order", (): void => {
  const broken: IAutoMovieRigSolid = {
    ...base("missing"), kind: "mesh", closed: false,
    positions: Float64Array.of(0, 0, 0), indices: Uint32Array.of(0, 1, 2),
  };
  const faults: (readonly (number | string)[])[] = [];
  const answer: IAutoMovieCompilerEnvironment.ITouch | null = firstTouch({
    body: goes("near", [ball("own", 1)], [0, at(0, 0, 0)]),
    others: [
      goes("initial", [ball("first", 1)], [0, at(1, 0, 0)]),
      goes("distant", [broken, box("valid", at(1, 1, 1))],
        [1, at(100, 0, 0)], [0, at(100, 0, 0)]),
      goes("absent", []),
    ],
  }, ({ segments }) => { faults.push(segments); });
  assert.equal(answer?.id, "initial");
  assert.deepEqual(faults, [
    ["others", 1, "stops", 1, "time"],
    ["others", 1, "solids", 0],
    ["others", 1, "solids", 0],
    ["others", 2, "stops"],
    ["others", 2, "solids"],
  ]);
});

test("interior margin crossing preserves a narrow gap after a common translation", (): void => {
  const shift: number = 9_007_199_254_740_992;
  const body: Traveller = goes("one", [ball("a", 0.5)], [0, at(shift, 0, 0)]);
  const other: Traveller = goes("two", [ball("b", 0.5, at(-1, 0, 0))],
    [0, at(shift + 4, 0, 0)], [1, at(shift, 0, 0)]);
  const hit: IAutoMovieCompilerEnvironment.ITouch | null = touch(body, [other]);
  assert.ok(hit && hit.time < 0.5 && hit.gap < MARGIN);
  assert.equal(hit.gap, 2 - 4 * hit.time);
  assert.equal(hit.normal.x, 1);
});

test("interior margin crossing distinguishes a real entry from the first reportable gap", (): void => {
  const margin: number = 1 / 1024;
  const fixed: Traveller = goes("fixed", [ball("a", 1)], [0, at(0, 0, 0)]);
  // At the first stop the second radius is half the distance from
  // the margin to its predecessor. The midpoint rounds up to even.
  const radius: number = (margin - previous(margin)) / 2;
  const bead: IAutoMovieRigSolid = ball("b", radius);
  const initial: Stop = [0, at(1 + margin, 0, 0)];
  const faults: (readonly (number | string)[])[] = [];
  const missing: IAutoMovieCompilerEnvironment.ITouch | null = firstTouch({
    body: fixed, others: [goes("static", [bead], initial)], margin,
  }, ({ segments }) => { faults.push(segments); });
  assert.equal(missing, null);
  assert.deepEqual(faults, [["others", 0, "solids", 0]]);
  const moving: Traveller = goes("moving", [bead], initial, [1, at(1, 0, 0)]);
  const hit: IAutoMovieCompilerEnvironment.ITouch | null =
    firstTouch({ body: fixed, others: [moving], margin }, (fault) => { throw fault; });
  assert.ok(hit && hit.time === Number.MIN_VALUE);
  assert.equal(hit.gap, previous(margin));
});

test("interior margin crossing rescales across squared underflow and overflow", (): void => {
  for (const scale of [1e-200, 1, 1e200]) {
    const margin: number = scale / 1024;
    const body: Traveller = goes("fixed", [ball("a", scale / 2)], [0, at(0, 0, 0)]);
    const other: Traveller = goes("moving", [ball("b", scale / 2)],
      [0, at(0, 0, 2 * scale)], [1, at(0, 0, 0)]);
    const hit: IAutoMovieCompilerEnvironment.ITouch | null =
      firstTouch({ body, others: [other], margin }, (fault) => { throw fault; });
    // All lengths differ by powers of two, so the infimum is a binary fraction.
    assert.ok(hit && previous(hit.time) === (1 - 1 / 1024) / 2);
    assert.ok(hit.gap > 0 && hit.gap < margin);
    assert.equal(hit.normal.z, 1);
    assert.ok(Math.abs(hit.at.z / scale - (1.5 - 2 * hit.time)) < 2 * Number.EPSILON);
  }
});

test("interior margin crossing keeps ties across unequal stop clocks and fixed axial offsets", (): void => {
  const body: Traveller = goes("fixed", [ball("a", 0.5)], [-1, at(0, 0, 0)]);
  const straight: Traveller = goes("straight", [ball("b", 0.5)],
    [0, at(2, 0, 0)], [2, at(0, 0, 0)]);
  const axial: Traveller = goes("axial", [ball("c", 0.5, at(0, 0, 2))],
    [0, at(2, 0, -2)], [0.25, at(1.75, 0, -2)],
    [2, at(0, 0, -2), { x: 0, y: 0, z: 1, w: 0 }]);
  const first: IAutoMovieCompilerEnvironment.ITouch | null = touch(body, [straight, axial]);
  const second: IAutoMovieCompilerEnvironment.ITouch | null = touch(body, [axial, straight]);
  assert.ok(first && second);
  assert.equal(first.id, "straight");
  assert.equal(second.id, "axial");
  assert.equal(first.time, second.time);
  assert.equal(first.gap, second.gap);
  assert.deepEqual(first.at, second.at);
  assert.deepEqual(first.normal, second.normal);
});

test("interior margin crossing clips a capsule at its seam and reports the second surface in either order", (): void => {
  const margin: number = 1 / 16;
  const rod: Traveller = goes("rod", [{
    ...base("sleeve"), kind: "capsule", radius: 0.125, halfLength: 0.5,
  }], [0, at(0, 0, 0)]);
  const ask = (body: Traveller, other: Traveller): IAutoMovieCompilerEnvironment.ITouch => {
    const hit: IAutoMovieCompilerEnvironment.ITouch | null =
      firstTouch({ body, others: [other], margin }, (fault) => { throw fault; });
    assert.ok(hit && hit.gap > 0 && hit.gap < margin);
    return hit;
  };
  const bead: IAutoMovieRigSolid = ball("bead", 0.125);
  // Enter the cylindrical part at one third of a second, before contact.
  const side: Traveller = goes("side", [bead], [0, at(0.75, 0.75, 0)], [1, at(-0.25, 0, 0)]);
  const outer: IAutoMovieCompilerEnvironment.ITouch = ask(side, rod);
  const inner: IAutoMovieCompilerEnvironment.ITouch = ask(rod, side);
  assert.equal(previous(outer.time), 0.5 - margin);
  assert.equal(outer.time, inner.time);
  assert.equal(outer.gap, 0.5 - outer.time);
  assert.equal(inner.gap, outer.gap);
  assert.equal(outer.normal.x, -1);
  assert.equal(inner.normal.x, 1);
  assert.equal(outer.at.x, 0.125);
  assert.equal(inner.at.x, 0.625 - inner.time);
  assert.equal(inner.at.y, outer.at.y);
  // The cap's centre, the bead and their closest points stay on a 3-4-5 ray.
  const cap: Traveller = goes("end", [bead], [0, at(0.375, 1, 0)], [1, at(0, 0.5, 0)]);
  const tip: IAutoMovieCompilerEnvironment.ITouch = ask(cap, rod);
  assert.equal(previous(tip.time), 0.5);
  assert.equal(tip.normal.x, -3 / 5);
  assert.equal(tip.normal.y, -4 / 5);
  assert.equal(tip.at.x, 3 / 40);
  assert.equal(tip.at.y, 0.6);
  const reversed: IAutoMovieCompilerEnvironment.ITouch = ask(rod, cap);
  assert.equal(reversed.time, tip.time);
  assert.equal(reversed.gap, tip.gap);
  assert.equal(reversed.normal.x, 3 / 5);
  assert.equal(reversed.normal.y, 4 / 5);
});

test("interior margin crossing reads convex faces, mesh interiors and a cylinder cap", (): void => {
  const fixed: IAutoMovieRigSolid[] = [
    box("box", at(0.5, 0.5, 0.5)),
    { ...base("disc"), kind: "cylinder", radius: 0.5, halfLength: 0.5 },
    {
      ...base("face"), kind: "mesh", closed: false,
      positions: Float64Array.of(-1, 0.5, -1, 0, 0.5, 1, 1, 0.5, -1),
      indices: Uint32Array.of(0, 1, 2),
    },
  ];
  for (const target of fixed) {
    const body: Traveller = goes("probe", [ball("tip", 0.25)],
      [0, at(0, 1.5, 0)], [1, at(0, 0.5, 0)]);
    const against: Traveller = goes("static", [target], [0, at(0, 0, 0)]);
    const found: IAutoMovieCompilerEnvironment.ITouch | null =
      firstTouch({ body, others: [against], margin: 1 / 1024 }, (fault) => { throw fault; });
    assert.ok(found && previous(found.time) === 0.75 - 1 / 1024);
    assert.equal(found.gap, 0.75 - found.time);
    assert.ok(Math.abs(found.at.y - 0.5) <= Number.EPSILON);
    assert.ok(Math.abs(found.normal.y + 1) <= Number.EPSILON);
  }
});

test("interior margin crossing restores the enclosing mesh and terrain after a trial exit", (): void => {
  const cube: IAutoMovieRigSolid = {
    ...base("cube"), kind: "mesh", closed: true,
    positions: Float64Array.from([-1, 1].flatMap((z) =>
      [-1, 1].flatMap((y) => [-1, y, z, 1, y, z]))),
    indices: Uint32Array.of(1, 3, 7, 1, 7, 5, 0, 4, 6, 0, 6, 2, 2, 6, 7, 2, 7, 3,
      0, 1, 5, 0, 5, 4, 4, 5, 7, 4, 7, 6, 0, 2, 3, 0, 3, 1),
  };
  const terrain: IAutoMovieRigSolid = {
    id: "ground", material: "soil", kind: "terrain",
    ground: {
      kind: "ground", key: "floor", spaceId: "field", surfaceId: "floor", holes: [],
      rule: { kind: "constant", value: 0 },
      boundary: [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 }],
    },
  };
  for (const shape of [cube, terrain]) for (const shift of [0, 1_099_511_627_776]) {
    const volume = goes("volume", [shape], [0, at(shift, 0, 0)]);
    const centre = shape === cube ? at(shift + 0.25, 0, 0) : at(shift, -0.75, 0);
    const ballAt = goes("probe", [ball("core", 0.125)], [0, centre]);
    for (const [body, other] of [[volume, ballAt], [ballAt, volume]] as const) {
      const hit = touch(body, [other]);
      assert.ok(hit && hit.time === 0 && hit.id === other.id);
      // The nearest boundary is 0.75 m from the centre in either case.
      assert.ok(Math.abs(hit.gap + 0.875) <= 1e-9);
      const normal: number = shape === cube ? hit.normal.x : hit.normal.y;
      assert.ok(Math.abs(normal - (body === volume ? 1 : -1)) <= 1e-9);
    }
  }
  // The ground's display weld may absorb this displacement. The
  // exact centre is beyond its wall by one tick at two metres.
  const outside = goes("outside", [ball("small", Number.EPSILON / 4)],
    [0, at(2 + 2 * Number.EPSILON, -0.75, 0)]);
  const floor = goes("floor", [terrain], [0, at(0, 0, 0)]);
  for (const [body, other] of [[floor, outside], [outside, floor]] as const)
    assert.equal(firstTouch({ body, others: [other], margin: Number.EPSILON / 4 },
      (fault) => { throw fault; }), null);
});

/** One common pace. Ask every narrow pair, with no swept or winner cut. */
function exhaustive(
  body: Traveller,
  others: readonly Traveller[],
  margin: number,
): IAutoMovieCompilerEnvironment.ITouch | null {
  const [first, ...rest] = [body, ...others].map((one) =>
    prepareTraveller(one, [], (fault) => { throw fault; })!);
  assert.ok(first);
  const workspace = createSurfaceGapWorkspace(
    [first, ...rest].flatMap(({ solids }) => solids.map(({ body }) => body)),
  );
  const out = createSurfaceGap();
  let best: ITravelEntry | null = null;
  let hit: IAutoMovieCompilerEnvironment.ITouch | null = null;
  for (const second of rest) for (const own of first.solids) for (const other of second.solids) {
    const linear = linearSphereEntry(first, own, second, other, 0, 1, margin);
    const entry = linear === undefined
      ? surfaceEntry(first, own, second, other, 0, 1, margin, workspace, out)
      : linear;
    if (entry === null) continue;
    assert.ok(!entry.unresolved && entry.time !== null && entry.gap !== undefined && entry.gap < margin);
    if (best !== null) {
      const order = compareEntries(entry, best);
      assert.notEqual(order, null);
      if (order! >= 0) continue;
    }
    best = entry;
    assert.ok(readTravelWitness(first, own, second, other, entry.time, () => workspace, out));
    hit = {
      id: second.id, own: own.id, solid: other.id, time: entry.time, gap: entry.gap,
      at: { ...out.pointB }, normal: { ...out.normal },
    };
  }
  return hit;
}

test("interior margin crossing agrees with exhaustive grazing and rotating sweeps", (): void => {
  const margin: number = 1 / 1024;
  const origin = at(0, 0, 0);
  const fixed = goes("fixed", [ball("ball", 0.5)], [0, origin]);
  const far = goes("distant", [ball("ball", 0.5)], [0, at(0, 8, 0)]);
  for (const delta of [0, -Number.EPSILON, Number.EPSILON]) {
    const y: number = 1 + margin + delta;
    const sweep = (id: string): Traveller =>
      goes(id, [ball(id, 0.5)], [0, at(-1, y, 0)], [1, at(3, y, 0)]);
    const others = [far, sweep("first"), sweep("second")];
    const hit = firstTouch({ body: fixed, others, margin }, (fault) => { throw fault; });
    assert.deepEqual(hit, exhaustive(fixed, others, margin));
    assert.equal(hit?.id, delta < 0 ? "first" : undefined);
  }
  const arm = goes("arm", [ball("tip", 0.125, at(1, 0, 0))],
    [0, origin], [1, origin, { x: 0, y: 0, z: 1, w: 0 }]);
  for (const y of [1, -1, 1]) {
    const others = [far, goes("pin", [ball("pin", 0.125)], [0, at(0, y, 0)])];
    const hit = touch(arm, others);
    assert.deepEqual(hit, exhaustive(arm, others, MARGIN));
    assert.equal(hit?.id, y === 1 ? "pin" : undefined);
  }
});

test("interior margin crossing prunes sparse paces without changing dense ties or edited neighbours", (): void => {
  const body: Traveller = goes("mover", [ball("a", 0.5)], [0, at(0, 0, 0)], [1, at(2, 0, 0)]);
  function measure(
    distances: readonly number[],
    direct: boolean,
  ): readonly [IAutoMovieCompilerEnvironment.ITouch | null, number] {
    let radii: number = 0;
    const others: Traveller[] = distances.map((y, index) => {
      // With coincident origins every broad box overlaps. Move only the
      // origin in the other encoding, leaving the exact centres unchanged.
      const origin: number = direct ? 0 : y;
      const shape: IAutoMovieRigSolid = {
        ...base("b", at(1.5, y - origin, 0)), kind: "sphere",
        get radius() { ++radii; return 0.5; },
      };
      return goes(String(index), [shape], [0, at(0, origin, 0)]);
    });
    const expected = exhaustive(body, others, MARGIN);
    const all: number = radii - distances.length - (expected === null ? 0 : 1);
    assert.equal(all, distances.length);
    radii = 0;
    const result: IAutoMovieCompilerEnvironment.ITouch | null = touch(body, others);
    assert.deepEqual(result, expected);
    // Each sphere is prepared once. A selected witness uses its radius
    // once more for the surface point. The other reads form quadratics.
    return [result, radii - distances.length - (result === null ? 0 : 1)];
  }
  for (const count of [8, 16]) {
    const sparse: number[] = Array.from({ length: count }, (_, index) => 8 + index);
    for (const values of [sparse, sparse.map(() => 0.75),
      sparse.map((y, index) => index === 0 ? 0.75 : y),
      sparse.map((y, index) => index === 1 ? 0.75 : y),
      sparse.map((y, index) => index === count - 1 ? 0.75 : y), sparse]) {
      const [direct, calls] = measure(values, true);
      const [indexed, remaining] = measure(values, false);
      assert.deepEqual(indexed, direct);
      assert.equal(calls, count);
      assert.equal(remaining, values.filter((y) => y < 1).length);
      const choice: number = values.findIndex((y) => y < 1);
      assert.equal(indexed?.id, choice === -1 ? undefined : String(choice));
    }
  }
});

test("interior margin crossing asks exact numbers only next to the margin", (): void => {
  const origin: IAutoMovieVector3 = at(0, 0, 0);
  /** Swing a ball one metre from its axis by a quarter turn over a post, and count how often its radius is asked beyond its preparation. */
  function swing(height: number, paces: number): readonly [IAutoMovieCompilerEnvironment.ITouch | null, number] {
    let reads: number = 0;
    const tip: IAutoMovieRigSolid = { ...base("tip", at(1, 0, 0)), kind: "sphere", get radius() { ++reads; return 0.125; } };
    const arm: Traveller = goes("arm", [tip], ...Array.from({ length: paces + 1 }, (_, i): Stop =>
      [i / paces, origin, AutoMovieGeometryQuaternion.prepareAxisAngle(at(0, 0, 1))((90 * i) / paces)]));
    prepareTraveller(arm, [], (fault) => { throw fault; });
    const prepared: number = reads;
    reads = 0;
    // The post ends below the middle of the way of the ball, so the ball passes over it and moves on.
    const reach: number = Math.SQRT1_2 * (1 - 0.125 - height);
    const found = touch(arm, [goes("post", [box("head", at(0.25, 0.25, 0.25), at(reach - 0.25, reach - 0.25, 0))], [0, origin])]);
    return [found, reads - prepared];
  }
  for (const paces of [1, 7, 61]) {
    assert.deepEqual(swing(0.05, paces), [null, 0]);
    // Steps by the speed alone need more than 4096 to pass this close, and leave the way unresolved.
    assert.deepEqual(swing(MARGIN + 1e-8, paces), [null, 0]);
    // Next to the margin the exact numbers decide.
    for (const height of [MARGIN - 1e-8, -0.05]) {
      const [hit, met] = swing(height, paces);
      assert.ok(hit && hit.gap < MARGIN);
      assert.ok(met > 0 && met <= 6, `${met} exact readings of a touch at ${height} m in ${paces} paces`);
    }
  }
});

test("interior margin crossing reads only the nearest leaf on either side of a prepared tree", (): void => {
  const origin = [MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO];
  const prepare = (shape: IAutoMovieRigSolid): ITraveller.ISolid =>
    prepareTraveller(goes("link", [shape], [0, at(0, 0, 0)]), ["body"], (fault) => { throw fault; })!.solids[0]!;
  const probe: ITraveller.ISolid = prepare(ball("probe", 0.25, at(0, 1.5, 0)));
  const centre = solidFrame(probe, origin, STILL).origin;
  for (const count of [16, 32]) for (const side of [-1, 1]) {
    const positions: Float64Array = new Float64Array(9 * count);
    for (let i: number = 0; i < count; ++i) {
      const x: number = side * 4 * i;
      positions.set([x - 1, 0.5, -1, x, 0.5, 1, x + 1, 0.5, -1], 9 * i);
    }
    const deck: ITraveller.ISolid = prepare({
      ...base("deck"), kind: "mesh", closed: false, positions,
      indices: Uint32Array.from({ length: 3 * count }, (_, i) => i),
    });
    const measure = (direct: boolean): number => {
      let reads: number = 0;
      const corners: Float64Array = new Proxy(deck.body.corners, {
        get(target, key) {
          if (typeof key === "string" && Number(key) % 9 === 0) ++reads;
          return Reflect.get(target, key, target);
        },
      });
      // A single leaf contains the identical triangles in the same order.
      let visits: number = 0;
      let bounds: number = 0;
      let updates: number = 0;
      const tree: Float64Array = direct ? deck.body.nodes.slice(0, 8) : deck.body.nodes;
      if (direct) tree.set([0, count], 6);
      const nodes = new Proxy(tree, {
        get(target, key) {
          if (typeof key === "string" && Number(key) % 8 === 7) ++visits;
          if (typeof key === "string" && Number(key) % 8 < 6) ++bounds;
          return Reflect.get(target, key, target);
        },
        set(target, key, value) {
          ++updates;
          return Reflect.set(target, key, value, target);
        },
      });
      const target: ITraveller.ISolid = { ...deck, body: { ...deck.body, nodes, corners } };
      const distance: ReturnType<typeof squaredSurfaceGap> = side < 0
        ? squaredSurfaceGap(probe, centre, STILL, target, origin, STILL, [0, 0])
        : squaredSurfaceGap(target, origin, STILL, probe, centre, STILL, [0, 0]);
      assert.ok(distance && distance.numerator === distance.denominator);
      assert.equal(updates, 0);
      // Every split halves the primitive count, until four remain.
      assert.equal(visits, direct ? 1 : count === 16 ? 3 : 4);
      // Each opened branch reads six coordinates of each child once.
      assert.equal(bounds, direct ? 0 : count === 16 ? 24 : 36);
      return reads;
    };
    assert.equal(measure(true), count);
    assert.equal(measure(false), 4);
  }
});

test("interior margin crossing follows both sides of a mesh edit through the prepared tree", (): void => {
  const body: Traveller = goes("probe", [ball("tip", 0.25)],
    [0, at(0, 1.5, 0)], [1, at(0, 0.5, 0)]);
  for (const count of [16, 32]) {
    const positions: Float64Array = new Float64Array(9 * count);
    const face = (index: number, x: number, y: number): void => {
      positions.set([x - 1, y, -1, x, y, 1, x + 1, y, -1], 9 * index);
    };
    for (let i: number = 0; i < count; ++i) face(i, 4 * i, 0.5);
    const target: Traveller = goes("deck", [{
      ...base("faces"), kind: "mesh", closed: false, positions,
      indices: Uint32Array.from({ length: 3 * count }, (_, i) => i),
    }], [0, at(0, 0, 0)]);
    const read = (): IAutoMovieCompilerEnvironment.ITouch | null =>
      firstTouch({ body, others: [target], margin: 1 / 1024 }, (fault) => { throw fault; });
    const first: IAutoMovieCompilerEnvironment.ITouch | null = read();
    assert.ok(first && previous(first.time) === 0.75 - 1 / 1024);
    face(0, -4, 0.5);
    assert.equal(read(), null);
    face(count - 1, 0, 0.75);
    const moved: IAutoMovieCompilerEnvironment.ITouch | null = read();
    assert.ok(moved && previous(moved.time) === 0.5 - 1 / 1024);
    assert.ok(Math.abs(moved.at.y - 0.75) < Number.EPSILON);
    face(count - 1, 4 * (count - 1), 0.5);
    face(0, 0, 0.5);
    assert.deepEqual(read(), first);
  }
});

test("interior margin crossing certifies a box face and a stationary equal gap", (): void => {
  const half: IAutoMovieVector3 = at(0.5, 0.25, 0.125);
  const margin: number = 1 / 1024;
  const other: Traveller = goes("other", [box("fixed", half)], [0, at(0, 0, 0)]);
  const ask = (from: number, to: number): IAutoMovieCompilerEnvironment.ITouch | null =>
    firstTouch({
      body: goes("body", [box("travels", half)], [0, at(from, 0, 0)], [1, at(to, 0, 0)]),
      others: [other], margin,
    }, (fault) => { throw fault; });
  assert.equal(ask(1 + margin, 1 + margin), null);
  assert.equal(ask(1 + margin, 2), null);
  const found: IAutoMovieCompilerEnvironment.ITouch | null = ask(1.5, 0.5);
  assert.ok(found && previous(found.time) === 0.5 - margin);
  assert.equal(found.gap, 0.5 - found.time);
  assert.ok(Math.abs(found.normal.x + 1) < Number.EPSILON);
  assert.ok(Math.abs(found.at.x - 0.5) < Number.EPSILON);
  const overlap: IAutoMovieCompilerEnvironment.ITouch | null = ask(0.875, 2);
  assert.ok(overlap && overlap.time === 0 && Math.abs(overlap.gap + 0.125) < Number.EPSILON);
});

test("interior margin crossing certifies a long parallel slide one coordinate step above the margin", (): void => {
  const margin: number = 1 / 1024;
  const half: IAutoMovieVector3 = at(8, 0.5, 0.25);
  const body: Traveller = goes("deck", [box("base", half)], [0, at(0, 0, 0)]);
  // The link origins run along the same line. Only the solids are offset.
  // A speed-only step would cover less than one part in 10^15 of the slide.
  for (const delta of [-Number.EPSILON, 0, Number.EPSILON]) {
    const other: Traveller = goes("slide", [box("runner", half, at(0, 1 + margin + delta, 0))],
      [0, at(-4, 0, 0)], [1, at(4, 0, 0)]);
    const found: IAutoMovieCompilerEnvironment.ITouch | null =
      firstTouch({ body, others: [other], margin }, (fault) => { throw fault; });
    if (delta < 0) assert.ok(found && found.time === 0 && found.gap === margin + delta);
    else assert.equal(found, null);
  }
});

test("interior margin crossing cancels common translation on unequal box clocks without dropping drift", (): void => {
  const run: number = 1_073_741_824;
  const half: IAutoMovieVector3 = at(0.5, 0.25, 0.125);
  const margin: number = 1 / 1024;
  const body: Traveller = goes("one", [box("left", half)], [0, at(0, 0, 0)], [1, at(run, 0, 0)]);
  const ask = (drift: number): IAutoMovieCompilerEnvironment.ITouch | null => {
    const other: Traveller = goes("two", [box("right", half)],
      [0, at(1.125, 0, 0)], [0.25, at(run / 4 + 1.125 - drift / 4, 0, 0)],
      [1, at(run + 1.125 - drift, 0, 0)]);
    return firstTouch({ body, others: [other], margin }, (fault) => { throw fault; });
  };
  assert.equal(ask(0), null);
  assert.equal(ask(0.125 - margin), null);
  const found: IAutoMovieCompilerEnvironment.ITouch | null = ask(0.25);
  assert.ok(found && previous(found.time) === 4 * (0.125 - margin));
  assert.equal(found.gap, 0.125 - found.time / 4);
  assert.equal(found.normal.x, 1);
  assert.equal(found.at.x, run * found.time + 0.625 - found.time / 4);
});

test("interior margin crossing keeps a thin box inside a cylinder after cancelling its local offset", (): void => {
  const half = at(1 / 32, 1 / 32, 1 / 32);
  for (const x of [0, 0.375, -0.375]) for (const reversed of [false, true]) {
    const probe = goes("probe", [box("block", half)], [0, at(x, 0, 0)]);
    const ask = (offset: number) => {
      const drum = goes("drum", [{
        ...base("cylinder", at(offset, 0, 0)), kind: "cylinder", radius: 0.5, halfLength: 0.5,
      }], [0, at(-offset, 0, 0)]);
      return reversed ? touch(probe, [drum]) : touch(drum, [probe]);
    };
    const found = ask(0);
    assert.ok(found && found.time === 0 && found.gap < 0);
    assert.ok(Math.abs(found.gap + 0.5 + half.x - Math.abs(x)) <= 1e-12);
    assert.deepEqual(ask(Number.MAX_SAFE_INTEGER + 1), found);
  }
});

test("interior margin crossing separates both cylinder caps, sides and an oblique corner by one tick", (): void => {
  const half = at(1 / 32, 1 / 32, 1 / 32);
  const drum = goes("drum", [{
    ...base("drum"), kind: "cylinder", radius: 0.5, halfLength: 0.5,
  }], [0, at(0, 0, 0)]);
  for (const sign of [-1, 1]) for (const reversed of [false, true]) {
    const ask = (margin: number, ...stops: Stop[]) => {
      const probe = goes("probe", [box("block", half)], ...stops);
      return firstTouch({ body: reversed ? drum : probe, others: [reversed ? probe : drum], margin },
        (fault) => { throw fault; });
    };
    // Every nearest box point is 5/8 from the axis or the cap midplane.
    for (const centre of [at(sign * 21 / 32, 0, 0), at(0, sign * 21 / 32, 0),
      at(sign * 13 / 32, 0, 17 / 32)]) {
      assert.equal(ask(previous(0.125), [0, centre]), null);
      assert.equal(ask(0.125, [0, centre]), null);
      const found = ask(0.125 + Number.EPSILON / 8, [0, centre]);
      assert.ok(found && found.time === 0 && found.gap === 0.125);
    }
    const found = ask(1 / 1024, [0, at(sign * 33 / 32, 0, 0)], [1, at(sign / 32, 0, 0)]);
    assert.ok(found && previous(found.time) === 0.5 - 1 / 1024);
    assert.equal(found.gap, 0.5 - found.time);
  }
});

test("interior margin crossing preserves the local vertices of a translated mesh and hull", (): void => {
  const probe = goes("probe", [ball("tip", 1 / 8)], [0, at(0.5, 0.25, 0)]);
  const points = [at(-1, 0, -1), at(0, 0, 1), at(1, 0, -1), at(0, -1, 0)];
  for (const hull of [true, false]) for (const reversed of [false, true]) {
    const ask = (offset: number) => {
      const common = base("surface", at(offset, 0, 0));
      const shape: IAutoMovieRigSolid = hull ? { ...common, kind: "hull", points } : {
        ...common, kind: "mesh", closed: false,
        positions: Float64Array.from(points.flatMap(({ x, y, z }) => [x, y, z])),
        indices: Uint32Array.of(0, 1, 2),
      };
      const target = goes("target", [shape], [0, at(-offset, 0, 0)]);
      return firstTouch({ body: reversed ? target : probe, others: [reversed ? probe : target], margin: 0.25 },
        (fault) => { throw fault; });
    };
    const found = ask(0);
    assert.ok(found && found.time === 0 && found.gap === 0.125);
    assert.deepEqual(ask(Number.MAX_SAFE_INTEGER + 1), found);
  }
});

test("interior margin crossing measures a cylinder rim beyond both its radius and cap", (): void => {
  const target: Traveller = goes("spool", [{
    ...base("cylinder"), kind: "cylinder", radius: 0.5, halfLength: 0.5,
  }], [0, at(0, 0, 0)]);
  // A 3-4-5 triangle outside the rim gives a centre distance of 5/8.
  const body: Traveller = goes("probe", [ball("round", 0.5)], [0, at(0.875, 1, 0)]);
  const ask = (margin: number): IAutoMovieCompilerEnvironment.ITouch | null =>
    firstTouch({ body, others: [target], margin }, (fault) => { throw fault; });
  assert.equal(ask(0.125), null);
  const found: IAutoMovieCompilerEnvironment.ITouch | null = ask(0.125 + Number.EPSILON);
  assert.ok(found && found.time === 0 && found.gap === 0.125);
  assert.ok(Math.abs(found.at.x - 0.5) < 1e-9 && Math.abs(found.at.y - 0.5) < 1e-9);
});

test("interior margin crossing projects onto the circular rim between polygon vertices", (): void => {
  const target: Traveller = goes("spool", [{
    ...base("cylinder"), kind: "cylinder", radius: 0.25, halfLength: 0.5,
  }], [0, at(0, 0, 0)]);
  // A 3-4-5 triangle in the horizontal plane gives a radial distance
  // of 5/8. The excess of 3/8 and the height of 4/8 give another 5/8.
  const probe: Traveller = goes("probe", [ball("round", 0.5)], [0, at(0.375, 1, 0.5)]);
  const ask = (margin: number): IAutoMovieCompilerEnvironment.ITouch | null =>
    firstTouch({ body: probe, others: [target], margin }, (fault) => { throw fault; });
  assert.equal(ask(0.125), null);
  const hit: IAutoMovieCompilerEnvironment.ITouch | null = ask(0.125 + Number.EPSILON);
  assert.ok(hit && hit.time === 0 && hit.gap === 0.125);
  assert.deepEqual(hit.at, at(0.15, 0.5, 0.2));
  assert.ok(Math.abs(hit.normal.x + 9 / 25) <= Number.EPSILON);
  assert.ok(Math.abs(hit.normal.y + 4 / 5) <= Number.EPSILON);
  assert.ok(Math.abs(hit.normal.z + 12 / 25) <= Number.EPSILON);
});

/** Whether something was met within the margin before the exact second, and never after it. */
function meets(found: IAutoMovieCompilerEnvironment.ITouch | null, second: number, speed: number): boolean {
  return !!found && found.time <= second + 1e-12 && found.time >= second - MARGIN / speed - 1e-12;
}

test("a body meets the nearest solid in its way, at the place and the second of its speed", (): void => {
  const crate = goes("crate", [ball("wheel", 0.5)], [0, at(0, 0, 0)], [10, at(20, 0, 0)]);
  const near = goes("near", [box("wall", at(0.5, 1, 1))], [0, at(6, 0, 0)]);
  const far = goes("far", [box("wall", at(0.5, 1, 1))], [0, at(12, 0, 0)]);
  // The ball reaches x = 5.5 with its middle at 5, at two metres a second.
  const found = touch(crate, [far, near]);
  assert.ok(meets(found, 2.5, 2));
  assert.deepEqual([found!.id, found!.own, found!.solid], ["near", "wheel", "wall"]);
  assert.ok(Math.abs(found!.at.x - 5.5) < 1e-12 && Math.abs(found!.normal.x - 1) < 1e-9);
  assert.ok(found!.gap < MARGIN && found!.gap > -1e-9);
});

test("a way with a corner goes round what the straight way hits", (): void => {
  const pillar = goes("pillar", [box("stone", at(1, 1, 1))], [0, at(5, 0, 5)]);
  const cart = [ball("bed", 0.5)];
  assert.equal(touch(goes("cart", cart, [0, at(0, 0, 0)], [1, at(10, 0, 0)], [2, at(10, 0, 10)]), [pillar]), null);
  // Straight across, the ball meets the edge at x = z = 4 when its middle is 0.5 before it.
  const speed: number = 10 * Math.SQRT2;
  const straight = touch(goes("cart", cart, [0, at(0, 0, 0)], [1, at(10, 0, 10)]), [pillar]);
  assert.ok(meets(straight, (4 * Math.SQRT2 - 0.5) / speed, speed));
});

test("a turning body meets what only its turn reaches", (): void => {
  // A bar of two metres turns ten degrees a second about its middle, towards a post beside it.
  const bar = goes("bar", [box("beam", at(1, 0.05, 0.05))], [0, at(0, 0, 0)], [9, at(0, 0, 0), AutoMovieGeometryQuaternion.prepareAxisAngle(at(0, 1, 0))(90)]);
  const post = goes("post", [ball("top", 0.1, at(0, 0, 0.9))], [0, at(0, 0, 0)]);
  // The post is met when its middle lies 0.15 beside the middle line of the bar.
  const degrees: number = 90 - Math.asin(0.15 / 0.9) * 180 / Math.PI;
  const found = touch(bar, [post]);
  assert.ok(found && found.time <= degrees / 10 + 1e-9);
  assert.ok(found.time >= (90 - Math.asin((0.15 + MARGIN) / 0.9) * 180 / Math.PI) / 10 - 1e-9);
  assert.equal(touch(bar, [goes("post", [ball("top", 0.1, at(0, 0, 1.2))], [0, at(0, 0, 0)])]), null);
});

test("two bodies that move are measured against each other", (): void => {
  const one = goes("one", [ball("a", 0.5)], [0, at(0, 0, 0)], [10, at(10, 0, 0)]);
  const towards = goes("two", [ball("b", 0.5)], [0, at(10, 0, 0)], [10, at(0, 0, 0)]);
  const beside = goes("two", [ball("b", 0.5)], [0, at(1.5, 0, 0)], [10, at(11.5, 0, 0)]);
  assert.ok(meets(touch(one, [towards]), 4.5, 2));
  assert.equal(touch(one, [beside]), null);
  // One that stands is met by what comes to it, after its own only stop.
  assert.ok(meets(touch(goes("one", [ball("a", 0.5)], [0, at(0, 0, 0)]), [towards]), 9, 1));
});

test("a body passes through the opening that its parts leave free", (): void => {
  const gate = goes("gate", [box("left", at(0.2, 1, 0.5), at(0, 0, -1.5)), box("right", at(0.2, 1, 0.5), at(0, 0, 1.5))], [0, at(5, 0, 0)]);
  const through = (radius: number) => touch(goes("cart", [ball("bed", radius)], [0, at(0, 0, 0)], [1, at(10, 0, 0)]), [gate]);
  assert.equal(through(0.9), null);
  assert.equal(through(1.1)?.id, "gate");
});

test("what cannot be read is told, and the rest is measured", (): void => {
  const told: (readonly (string | number)[])[] = [];
  const wall = [box("wall", at(0.5, 1, 1))];
  const found = firstTouch({
    body: goes("cart", [ball("bed", 0.5)], [0, at(0, 0, 0)], [0, at(3, 0, 0)], [5, at(10, 0, 0)]), margin: -1,
    others: [goes("nowhere", wall), goes("empty", [], [0, at(2, 0, 0)]), goes("broken", [], [0, at(3, 0, 0)]), goes("wall", wall, [0, at(6, 0, 0)])],
  }, ({ segments }) => { told.push(segments); });
  assert.ok(meets(found, 2.5, 2));
  assert.equal(found!.id, "wall");
  assert.deepEqual(told, [["margin"], ["body", "stops", 1, "time"], ["others", 0, "stops"], ["others", 1, "solids"], ["others", 2, "solids"]]);
  assert.equal(touch(goes("cart", [ball("bed", 0.5)], [0, at(0, 0, 0)], [5, at(10, 0, 0)]),
    [goes("near", wall, [0, at(3, 0, 0)]), goes("wall", wall, [0, at(6, 0, 0)])])?.id, "near");
  assert.equal(firstTouch({ body: goes("cart", wall), others: [goes("wall", wall, [0, at(0, 0, 0)])] }, () => {}), null);
});

test("a foot that goes down finds the floor on which it is, and none over a shaft", (): void => {
  /** A floor of eight metres that ends at a shaft of one metre in its middle. */
  const storey = (id: string, top: number): Traveller =>
    goes(id, [box("left", at(2, 0.1, 4), at(-2.5, -0.1, 0)), box("right", at(2, 0.1, 4), at(2.5, -0.1, 0))], [0, at(0, top, 0)]);
  const ladder = goes("ladder", [box("rung", at(0.5, 0.02, 4), at(0, -0.02, 0))], [0, at(0, 0, 0)]);
  const under = (x: number, height: number, ...floors: readonly Traveller[]) =>
    touch(goes("foot", [ball("sole", 0.05)], [0, at(x, height, 0)], [1, at(x, height - 9, 0)]), floors);
  // The order of the floors decides nothing.
  for (const floors of [[storey("low", 0), storey("high", 3)], [storey("high", 3), storey("low", 0)]]) {
    assert.deepEqual([1, 4].map((height) => under(2, height, ...floors)?.id), ["low", "high"]);
    assert.ok(Math.abs(under(2, 1, ...floors)!.at.y) < 1e-9 && Math.abs(under(2, 4, ...floors)!.at.y - 3) < 1e-9);
    assert.equal(under(0, 4, ...floors), null);
    assert.equal(under(0, 4, ...floors, ladder)?.id, "ladder");
  }
});

test("each of four feet on a slope finds its own place and the normal of the slope", (): void => {
  const [angle, radius, height]: readonly [number, number, number] = [20 * Math.PI / 180, 0.05, 1.5];
  const up: IAutoMovieVector3 = at(-Math.sin(angle), Math.cos(angle), 0);
  // The upper side of the hill goes through the origin and rises along x.
  const hill = goes("hill", [box("side", at(5, 0.5, 5))],
    [0, at(-0.5 * up.x, -0.5 * up.y, 0), AutoMovieGeometryQuaternion.prepareAxisAngle(at(0, 0, 1))(20)]);
  for (const x of [-0.8, 0.8])
    for (const z of [-0.2, 0.2]) {
      const found = touch(goes("hoof", [ball("sole", radius)], [0, at(x, height, z)], [1, at(x, height - 3, z)]), [hill]);
      // Its middle stands one radius off the slope when it touches.
      assert.ok(meets(found, (height - x * Math.tan(angle) - radius / Math.cos(angle)) / 3, 3 * Math.cos(angle)));
      const { at: place, normal } = found!;
      assert.ok(Math.abs(place.x * up.x + place.y * up.y) < 1e-9 && Math.abs(place.z - z) < 1e-9);
      // It leads from the foot into the hill.
      assert.ok(Math.hypot(normal.x + up.x, normal.y + up.y, normal.z) < 1e-9);
    }
});

test("two bodies that overlap from the first second on touch there, by the depth of their overlap", (): void => {
  const found = touch(goes("a", [ball("a", 1)], [2, at(0, 0, 0)], [3, at(9, 0, 0)]), [goes("b", [ball("b", 1)], [0, at(1.5, 0, 0)])]);
  assert.equal(found!.time, 2);
  assert.ok(Math.abs(found!.gap + 0.5) < 1e-9);
});

test("reports an unresolved finding when a cylinder depth reading overflows binary64", (): void => {
  const drum = (id: string, x: number): Traveller => goes(id, [{
    ...base("cylinder"), kind: "cylinder", radius: 0.5, halfLength: 0.5,
  }], [0, at(x, 0, 0)]);
  const faults: string[] = [];
  const hit: IAutoMovieCompilerEnvironment.ITouch | null = firstTouch({
    body: drum("a", -1e308),
    others: [drum("b", 1e308)],
    margin: 1e-3,
  }, ({ message }) => { faults.push(message); });
  assert.equal(hit, null);
  assert.equal(faults.length, 1);
  assert.match(faults[0]!, /unresolved/);
});
