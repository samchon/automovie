import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { chestBone, chestSoftSkin } from "../test/engine/chestSoftSkin";
import { softPanel } from "../test/engine/softPanel";
import { wearableSoftBodyTestDomain } from "../test/engine/wearableSoftBodyTestDomain";
import { prepareSimulateSoftBodyWithBoundaries } from "./prepareSimulateSoftBodyWithBoundaries";
import { prepareSoftBodyBoundaryIntegration } from "./prepareSoftBodyBoundaryIntegration";

/** Two free particles one metre apart, falling under gravity. */
function pair(
  solver: Partial<IAutoMovieSoftBodyDomain["solver"]> = {},
): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "pair",
    units: "meter",
    lattice: { columns: 2, rows: 1 },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 4,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 100,
      ...solver,
    },
    rest: [0, 0, 0, 1, 0, 0],
    mass: [1, 1],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

/** An empty boundary sample of one absolute step. */
function sample(step: number): IAutoMovieSoftBodyBoundarySample {
  return { step, anchors: [], capsules: [] };
}

test("refuses an initial sample that does not name step zero", () => {
  assert.throws(
    () => prepareSoftBodyBoundaryIntegration(pair(), null, [])(sample(1)),
    { message: 'soft body "pair" moving boundary[0] must name absolute step 0' },
  );
});

test("advances one fixed step a sample and reads the state", () => {
  const run = prepareSoftBodyBoundaryIntegration(pair(), null, [])(sample(0));
  assert.equal(run.step, 0);
  assert.deepEqual(Array.from(run.read().positions), [0, 0, 0, 1, 0, 0]);
  run.advance(sample(1));
  assert.equal(run.step, 1);
  // One semi-implicit Euler step: y = g dt^2.
  assert.equal(run.read().positions[1], -9.8 * 0.01 * 0.01);
});

test("refuses a step past the budget and a mismatched sample without spoiling the run", () => {
  const run = prepareSoftBodyBoundaryIntegration(
    pair({ maxSteps: 1 }),
    null,
    [],
  )(sample(0));
  assert.throws(() => run.advance(sample(5)), {
    message: 'soft body "pair" moving boundary[1] must name absolute step 1',
  });
  run.advance(sample(1));
  assert.throws(() => run.advance(sample(2)), {
    message:
      'soft body "pair" cannot be seeked to step 2: the declared budget stops at 1',
  });
  assert.equal(run.read().step, 1);
});

test("refuses every later call after a step fails part-way", () => {
  // At dt = 1 s the first step reaches v = -1.5e308; the second doubles it
  // past the largest binary64 and the prediction overflows.
  const run = prepareSoftBodyBoundaryIntegration(
    pair({ fixedStepDuration: 1, gravity: { x: 0, y: -1.5e308, z: 0 } }),
    null,
    [],
  )(sample(0));
  run.advance(sample(1));
  const overflow = { message: 'soft body "pair" overflowed binary64 at step 2' };
  assert.throws(() => run.advance(sample(2)), overflow);
  assert.throws(() => run.read(), overflow);
  assert.throws(() => run.invalidate(2), overflow);
  assert.throws(() => run.advance(sample(2)), overflow);
});

test("returns an invalidated run to the nearest kept step before the change", () => {
  // With no declared history a run keeps none and restarts.
  for (const [history, step] of [
    [undefined, 0],
    [{ stride: 1 }, 4],
    [{ stride: 2 }, 4],
    [{ stride: 3 }, 3],
  ] as const) {
    const run = prepareSoftBodyBoundaryIntegration(pair(), null, [], history)(sample(0));
    const read: IAutoMovieSoftBodyState[] = [run.read()];
    for (let next: number = 1; next <= 7; ++next) {
      run.advance(sample(next));
      read.push(run.read());
    }
    run.invalidate(8);
    assert.equal(run.step, 7);
    run.invalidate(5);
    assert.equal(run.step, step);
    assert.deepEqual(run.read(), read[step]);
    for (let next: number = step + 1; next <= 7; ++next) run.advance(sample(next));
    assert.deepEqual(run.read(), read[7]);
  }
});

test("refuses to invalidate the initial boundary", () => {
  const run = prepareSoftBodyBoundaryIntegration(pair(), null, [], { stride: 1 })(sample(0));
  run.advance(sample(1));
  for (const from of [0, -1, 0.5])
    assert.throws(() => run.invalidate(from), {
      name: "RangeError",
      message: `soft body "pair" cannot solve again from step ${from}: a revised boundary starts at step 1 or later`,
    });
  assert.equal(run.step, 1);
});

test("refuses a history over its byte budget when a run begins", () => {
  // Two particles of 89 bytes a state, and ten states through step 100.
  const begin = (bytes: number) => prepareSoftBodyBoundaryIntegration(pair(), null, [], { stride: 10, bytes })(sample(0));
  assert.throws(() => begin(1779), { name: "RangeError", message: /1780 bytes exceed the 1779-byte budget/ });
  assert.equal(begin(1780).step, 0);
});

describe("continuing a wearable run through revisions", () => {
  const TOLERANCE: number = 1e-12;
  const BASE: IAutoMovieSoftBodyDomain = wearableSoftBodyTestDomain();
  // Free particles under -8 m/s^2 gravity in eighth-second steps.
  const DOMAIN: IAutoMovieSoftBodyDomain = {
    ...BASE,
    anchors: [],
    colliders: [],
    solver: { ...BASE.solver, gravity: { x: 0, y: -8, z: 0 } },
  };
  const begin = (domain: IAutoMovieSoftBodyDomain = DOMAIN) => prepareSoftBodyBoundaryIntegration(domain, null, [], { stride: 1 });
  /** Pin particle 0 at (x, 1, 0) on step 2. */
  const pin = (x: number): IAutoMovieSoftBodyBoundarySample => ({ ...sample(2), anchors: [{ particle: 0, position: { x, y: 1, z: 0 } }] });
  /** Whether every coordinate of two states agrees within the tolerance. */
  const sameState = (a: IAutoMovieSoftBodyState, b: IAutoMovieSoftBodyState): boolean =>
    a.positions.every((value: number, index: number): boolean => nclose(value, b.positions[index]!, TOLERANCE)) &&
    a.velocities.every((value: number, index: number): boolean => nclose(value, b.velocities[index]!, TOLERANCE));

  test("continues a revised pin with its release velocity, matching an absolute seek", () => {
    const start = begin();
    const run = start(sample(0));
    const independent = start(sample(0));
    run.advance(sample(1));
    run.advance(pin(1));
    run.invalidate(2);
    // One free step: y = 1 - 8 (1/8)^2 = 7/8.
    assert.equal(run.step, 1);
    assert.ok(nclose(run.read().positions[1]!, 0.875, TOLERANCE));
    assert.throws(() => run.advance(sample(3)), { message: /absolute step 2/ });

    run.advance(pin(0.25));
    run.advance(sample(3));
    // The pin moved 1/4 in 1/8 s: release at 2 m/s along x, gravity cancels
    // the held step's vertical velocity.
    const released = run.read();
    assert.ok(nclose(released.positions[0]!, 0.5, TOLERANCE));
    assert.ok(nclose(released.positions[1]!, 1, TOLERANCE));
    assert.ok(nclose(released.velocities[0]!, 2, TOLERANCE));
    assert.ok(nclose(released.velocities[1]!, 0, TOLERANCE));

    run.advance(sample(4));
    const continued = run.read();
    assert.equal(independent.step, 0);
    assert.ok(nclose(independent.read().positions[1]!, 1, TOLERANCE));
    assert.ok(nclose(continued.positions[0]!, 0.75, TOLERANCE));
    assert.ok(nclose(continued.positions[1]!, 0.875, TOLERANCE));

    const releasedAt = (step: number): IAutoMovieSoftBodyBoundarySample => ({ ...sample(step), released: [0] });
    const replayed = prepareSimulateSoftBodyWithBoundaries({ ...DOMAIN, anchors: BASE.anchors })(4, [
      releasedAt(0),
      releasedAt(1),
      pin(0.25),
      releasedAt(3),
      releasedAt(4),
    ]);
    assert.ok(sameState(continued, replayed));
  });

  test("keeps the step an observer nests an advance in, and restores signed zero", () => {
    const start = begin();
    const nested = start({ ...sample(0), anchors: [{ particle: 0, position: { x: -0, y: 1, z: 0 } }] });
    nested.advance(sample(1));
    nested.invalidate(1);
    assert.equal(nested.step, 0);
    assert.ok(Object.is(nested.read().positions[0], -0));

    let preceding: IAutoMovieSoftBodyState | undefined;
    nested.advance(sample(1), {
      step: (): void => {
        preceding = nested.read();
        nested.advance(pin(0.25));
      },
    });
    assert.throws(() => nested.advance(sample(4)), { message: /absolute step 3/ });
    nested.invalidate(2);
    assert.equal(nested.step, 1);
    assert.deepEqual(nested.read(), preceding);
  });

  test("solves multi-grip trials again, held grips included, as the run that never tried them", () => {
    // Two particles joined by a stiff link, each gripped by its own moving anchor.
    const start = begin({ ...DOMAIN, solver: { ...DOMAIN.solver, stiffness: { structural: 1, shear: 0, bend: 0 } } });
    const grips = (step: number, ...xs: (number | null)[]): IAutoMovieSoftBodyBoundarySample => ({
      ...sample(step),
      anchors: xs.flatMap((x, particle) => (x === null ? [] : [{ particle, position: { x, y: 1 - particle / 2, z: 0 } }])),
    });
    const tried = start(sample(0));
    const direct = start(sample(0));
    for (const run of [tried, direct]) run.advance(grips(1, 0.125, 0.25));
    // Every trial returns to the same kept step, so its storage is reused.
    for (const trial of [grips(2, 0.5, null), grips(2, null, -0.5), grips(2, 1, 1), sample(2)]) {
      tried.advance(trial);
      tried.invalidate(2);
    }
    // A step while both grips hold, then a revised step that releases one.
    tried.advance(grips(2, 0.25, 0.5));
    tried.advance(grips(3, null, 0.75));
    tried.invalidate(3);
    tried.advance(sample(3));
    for (const step of [grips(2, 0.25, 0.5), sample(3)]) direct.advance(step);
    assert.equal(tried.step, 3);
    assert.deepEqual(tried.read(), direct.read());
  });
});

test("places each integration's back stops from its own boundary, a revised step included", () => {
  const panel: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 2, axisV: { x: 0, y: 0, z: -1 } });
  const begin = prepareSoftBodyBoundaryIntegration(
    {
      ...panel,
      solver: { ...panel.solver, gravity: { x: 0, y: 0, z: 0 }, iterations: 4, stiffness: { structural: 0, shear: 0, bend: 0 } },
      skin: chestSoftSkin([0, 1, 2, 3], Infinity, 0.5),
    },
    null,
    [],
    { stride: 1 },
  );
  const at = (step: number, y: number): IAutoMovieSoftBodyBoundarySample => ({ step, anchors: [], capsules: [], bones: [chestBone({ x: 0, y, z: 0 })] });
  // The flat panel's normal is +y, so each sphere's top is the chest height.
  const [first, second] = [begin(at(0, 0)), begin(at(0, 0))];
  first.advance(at(1, 0.125));
  second.advance(at(1, 0.5));
  assert.ok(nclose(first.read().positions[1]!, 0.125, 1e-12));
  first.advance(at(2, 0.375));
  assert.ok(nclose(first.read().positions[1]!, 0.375, 1e-12));
  first.invalidate(2);
  first.advance(at(2, 0.5));
  assert.ok(nclose(first.read().positions[1]!, 0.5, 1e-12));
  assert.ok(nclose(second.read().positions[1]!, 0.5, 1e-12));
});

test("requires each registered external capsule in every sample", () => {
  assert.throws(
    () =>
      prepareSoftBodyBoundaryIntegration(pair(), null, ["shin"])(sample(0)),
    {
      message:
        'soft body "pair" moving boundary[0] is missing registered capsule "shin"',
    },
  );
});
