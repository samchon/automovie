import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, test } from "../../../../../test/src/support/unit";
import type { ISoftBodyIntegrator } from "./ISoftBodyIntegrator";
import { prepareSoftBodyIntegrator } from "./prepareSoftBodyIntegrator";

/** A 2 x 2 sheet, one metre on a side, hung from particle 0 under gravity. */
function sheet(): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "sheet",
    units: "meter",
    lattice: { columns: 2, rows: 2 },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 4,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 100,
    },
    rest: [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1],
    mass: [1, 1, 1, 1],
    anchors: [{ id: "corner", particle: 0, position: null }],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

/** Assert two states equal bit for bit, signed zero included. */
function assertSameState(
  actual: IAutoMovieSoftBodyState,
  expected: IAutoMovieSoftBodyState,
): void {
  assert.equal(actual.step, expected.step);
  assert.equal(actual.contacts, expected.contacts);
  for (const key of ["positions", "velocities"] as const) {
    assert.equal(actual[key].length, expected[key].length);
    for (const [at, value] of expected[key].entries())
      assert.ok(
        Object.is(actual[key][at], value),
        `${key}[${at}]: ${actual[key][at]} is not ${value}`,
      );
  }
  assert.ok(Object.is(actual.maxSpeed, expected.maxSpeed));
  assert.ok(Object.is(actual.maxStrain, expected.maxStrain));
}

/** Advance a fresh run without saving and read it. */
function unsaved(steps: number): IAutoMovieSoftBodyState {
  const run: ISoftBodyIntegrator = prepareSoftBodyIntegrator(
    sheet(),
    null,
    undefined,
  )(null);
  for (let step: number = 0; step < steps; ++step)
    run.advance(null, null, false);
  return run.read();
}

test("free-falls an unconstrained pair one explicit step", () => {
  const domain: IAutoMovieSoftBodyDomain = {
    ...sheet(),
    lattice: { columns: 2, rows: 1 },
    rest: [0, 0, 0, 1, 0, 0],
    mass: [1, 1],
    anchors: [],
  };
  const run: ISoftBodyIntegrator = prepareSoftBodyIntegrator(
    domain,
    null,
    undefined,
  )(null);
  run.advance(null, null, false);
  const state: IAutoMovieSoftBodyState = run.read();
  // Semi-implicit Euler: v = g dt, y = v dt; the unit edge keeps its length.
  const fall: number = -9.8 * 0.01 * 0.01;
  assert.equal(state.step, 1);
  assert.deepEqual(
    [state.positions[0], state.positions[2], state.positions[3]],
    [0, 0, 1],
  );
  assert.equal(state.positions[1], fall);
  assert.equal(state.positions[4], fall);
  assert.ok(nclose(state.velocities[1]!, -0.098, 1e-15));
  assert.ok(nclose(state.velocities[4]!, -0.098, 1e-15));
  assert.equal(state.maxStrain, 0);
});

test("rewinds a saved step to the unsaved state bit for bit", () => {
  const run: ISoftBodyIntegrator = prepareSoftBodyIntegrator(
    sheet(),
    null,
    undefined,
  )(null);
  run.advance(null, null, true);
  run.advance(null, null, true);
  run.advance(null, null, true);
  run.rewind();
  assert.equal(run.step, 2);
  assertSameState(run.read(), unsaved(2));
  run.advance(null, null, false);
  assertSameState(run.read(), unsaved(3));
});

test("rewinds across unsaved advances to the latest saved step", () => {
  const run: ISoftBodyIntegrator = prepareSoftBodyIntegrator(
    sheet(),
    null,
    undefined,
  )(null);
  run.advance(null, null, true);
  run.advance(null, null, false);
  run.advance(null, null, false);
  run.advance(null, null, true);
  run.rewind();
  assertSameState(run.read(), unsaved(3));
});

test("refuses a rewind no saved advance precedes", () => {
  const refusal: { message: string } = {
    message: 'soft body "sheet" has no previous step saved',
  };
  const run: ISoftBodyIntegrator = prepareSoftBodyIntegrator(
    sheet(),
    null,
    undefined,
  )(null);
  assert.throws(() => run.rewind(), refusal);
  run.advance(null, null, true);
  run.advance(null, null, false);
  assert.throws(() => run.rewind(), refusal);
  run.advance(null, null, true);
  run.rewind();
  assert.throws(() => run.rewind(), refusal);
  assertSameState(run.read(), unsaved(2));
});

test("keeps interleaved runs of one preparation independent", () => {
  const begin: ReturnType<typeof prepareSoftBodyIntegrator> =
    prepareSoftBodyIntegrator(sheet(), null, undefined);
  const first: ISoftBodyIntegrator = begin(null);
  const second: ISoftBodyIntegrator = begin(null);
  first.advance(null, null, true);
  second.advance(null, null, false);
  first.advance(null, null, true);
  second.advance(null, null, true);
  second.advance(null, null, false);
  first.rewind();
  assertSameState(first.read(), unsaved(1));
  assertSameState(second.read(), unsaved(3));
  assert.throws(() => second.rewind(), {
    message: 'soft body "sheet" has no previous step saved',
  });
});

test("allocates one rewind checkpoint per run however saves interleave", () => {
  const typed: { slice: (...args: never[]) => unknown } =
    Object.getPrototypeOf(Float64Array.prototype);
  const slice: (...args: never[]) => unknown = typed.slice;
  let copies: number = 0;
  const run: ISoftBodyIntegrator = prepareSoftBodyIntegrator(
    sheet(),
    null,
    undefined,
  )(null);
  typed.slice = function (this: unknown, ...args: never[]): unknown {
    ++copies;
    return slice.apply(this, args);
  };
  try {
    for (const keep of [true, false, true, false, false, true, true])
      run.advance(null, null, keep);
  } finally {
    typed.slice = slice;
  }
  // The checkpoint copies position, velocity, carried, inverse mass and the
  // release flags once; every later save overwrites them in place.
  assert.equal(copies, 5);
  run.rewind();
  assertSameState(run.read(), unsaved(6));
});
