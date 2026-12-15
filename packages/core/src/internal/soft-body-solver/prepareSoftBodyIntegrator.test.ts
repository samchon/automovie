import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { validateSoftBodyDomain } from "../soft-body-validation/validateSoftBodyDomain";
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

test("rewinds the latest of interleaved saves bit for bit", () => {
  const run: ISoftBodyIntegrator = prepareSoftBodyIntegrator(
    sheet(),
    null,
    undefined,
  )(null);
  for (const keep of [true, false, true, false, false, true, true])
    run.advance(null, null, keep);
  run.rewind();
  assertSameState(run.read(), unsaved(6));
});

describe("capsule reactions of a pinned hem", () => {
  const DT: number = 1 / 4;
  const RADIUS: number = 1 / 4;
  const TOLERANCE: number = 1e-12;
  // A triangle pinned at vertices 1 and 2; vertex 0 (2 kg) is free.
  const DOMAIN: IAutoMovieIndexedSoftCloth = {
    type: "indexed-cloth",
    version: 1,
    units: "meter",
    id: "pinned-hem",
    rest: [0, 0, 0, 1, 0, 0, 1, 0, 1],
    indices: [0, 1, 2],
    mass: [2, 1, 1],
    solver: {
      fixedStepDuration: DT,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 4,
      stretchCompliance: 1 / 64,
      referenceSpeed: 1,
      maxSteps: 2,
    },
    anchors: [],
    states: [],
    colliders: [
      {
        kind: "body-capsule",
        id: "striker",
        actor: "carrier",
        capsule: { from: "leftLowerArm", to: "leftHand", radius: RADIUS },
      },
    ],
    wind: null,
    selfCollision: false,
    contact: null,
  };

  /** Pins at their rest positions (pin 1 at `pinX`) and a unit z capsule at `x`, centred at `centerZ`. */
  function boundary(step: number, x: number, pinX: number = 1, centerZ: number = 0): IAutoMovieSoftBodyBoundarySample {
    return {
      step,
      anchors: [
        { particle: 1, position: { x: pinX, y: 0, z: 0 } },
        { particle: 2, position: { x: 1, y: 0, z: 1 } },
      ],
      capsules: [{ id: "striker", from: { x, y: 0, z: centerZ - 1 / 2 }, to: { x, y: 0, z: centerZ + 1 / 2 }, radius: RADIUS }],
    };
  }

  /** A run whose striker capsule comes from the consumer, not a body. */
  function external(domain: IAutoMovieIndexedSoftCloth = DOMAIN) {
    return prepareSoftBodyIntegrator({ ...domain, colliders: [] }, null, new Set<number>(), true);
  }

  test("reports the capsule's opposite impulse after the step without changing the solve", () => {
    assert.ok(validateSoftBodyDomain({ domain: DOMAIN }).success);
    const begin = prepareSoftBodyIntegrator(DOMAIN, null, new Set<number>());
    const linked: ISoftBodyIntegrator = begin(boundary(0, -3 / 8));
    const prescribed: ISoftBodyIntegrator = begin(boundary(0, -3 / 8));
    const bodyMass: number = 2;
    const entrySpeed: number = 3 / 4;
    let bodySpeed: number = entrySpeed;
    let receipt: IAutoMovieSoftBodyObserver.ICapsuleImpulse | undefined;
    let centered: IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse | undefined;
    let stepRead: number = 0;
    let linearRead: number = 0;
    linked.advance(
      boundary(1, -3 / 16),
      {
        step: (step): void => {
          stepRead = step;
        },
        capsuleImpulses: (step, impulses): void => {
          assert.deepEqual([step, stepRead, impulses.length], [1, 1, 1]);
          receipt = impulses[0];
          bodySpeed += receipt!.impulse.x / bodyMass;
          linearRead = step;
        },
        capsuleSpatialImpulses: (step, impulses): void => {
          assert.deepEqual([step, linearRead, impulses.length], [1, 1, 1]);
          centered = impulses[0];
        },
      },
      false,
    );
    prescribed.advance(boundary(1, -3 / 16), null, false);
    const posed: IAutoMovieSoftBodyState = linked.read();
    const unobserved: IAutoMovieSoftBodyState = prescribed.read();
    // The capsule surface at -3/16 + 1/4 projects vertex 0 to x = 1/16.
    assert.equal(posed.contacts, 1);
    assert.ok(nclose(posed.positions[0]!, 1 / 16, TOLERANCE));
    assert.ok(nclose(posed.velocities[0]!, 1 / 4, TOLERANCE));
    assert.ok(posed.positions.every((value, i): boolean => nclose(value, unobserved.positions[i]!, TOLERANCE)));
    // 2 kg * 1/4 m/s back on the capsule: a 2 kg body slows from 3/4 to 1/2.
    assert.equal(receipt?.id, "striker");
    assert.ok(vclose(receipt!.impulse, { x: -1 / 2, y: 0, z: 0 }, TOLERANCE));
    assert.ok(nclose(bodySpeed, 1 / 2, TOLERANCE));
    assert.equal(centered?.id, "striker");
    assert.ok(vclose(centered!.impulse, { x: -1 / 2, y: 0, z: 0 }, TOLERANCE));
    assert.ok(vclose(centered!.angularImpulse, { x: 0, y: 0, z: 0 }, TOLERANCE));

    // Feeding the reaction back shortens both the capsule's and the cloth's travel.
    const linkedCenter: number = -3 / 16 + bodySpeed * DT;
    linked.advance(boundary(2, linkedCenter), null, false);
    prescribed.advance(boundary(2, -3 / 16 + entrySpeed * DT), null, false);
    assert.ok(nclose(linkedCenter, -1 / 16, TOLERANCE));
    assert.ok(nclose(linked.read().positions[0]!, 3 / 16, TOLERANCE));
    assert.ok(nclose(prescribed.read().positions[0]!, 1 / 4, TOLERANCE));
  });

  test("gives opposite world moments for a capsule centred above or below the contact", () => {
    for (const [centerZ, momentY] of [
      [1 / 4, 1 / 8],
      [-1 / 4, -1 / 8],
    ] as const) {
      const run: ISoftBodyIntegrator = external()(boundary(0, -3 / 8));
      let result: readonly IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse[] = [];
      run.advance(
        boundary(1, -3 / 16, 1, centerZ),
        {
          step: (): void => {},
          capsuleSpatialImpulses: (_step, impulses): void => {
            result = impulses;
          },
        },
        false,
      );
      assert.equal(result.length, 1);
      assert.equal(result[0]!.id, "striker");
      assert.ok(vclose(result[0]!.impulse, { x: -1 / 2, y: 0, z: 0 }, TOLERANCE));
      assert.ok(vclose(result[0]!.angularImpulse, { x: 0, y: momentY, z: 0 }, TOLERANCE));
      assert.ok(nclose(run.read().positions[0]!, 1 / 16, TOLERANCE));
    }
  });

  test("sums two contacts of unequal mass into one receipt with their signed moments", () => {
    const pairBoundary = (step: number, x: number): IAutoMovieSoftBodyBoundarySample => {
      const sample: IAutoMovieSoftBodyBoundarySample = boundary(step, x, 1, 1 / 2);
      return { ...sample, anchors: sample.anchors.slice(0, 1) };
    };
    const pair: ISoftBodyIntegrator = external({ ...DOMAIN, rest: [0, 0, 0, 1, 0, 0, 0, 0, 1] })(pairBoundary(0, -3 / 8));
    let impulses: readonly IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse[] = [];
    pair.advance(
      pairBoundary(1, -3 / 16),
      {
        step: (): void => {},
        capsuleSpatialImpulses: (_step, received): void => {
          impulses = received;
        },
      },
      false,
    );
    assert.equal(impulses.length, 1);
    assert.equal(impulses[0]!.id, "striker");
    assert.ok(vclose(impulses[0]!.impulse, { x: -3 / 4, y: 0, z: 0 }, TOLERANCE));
    assert.ok(vclose(impulses[0]!.angularImpulse, { x: 0, y: 1 / 8, z: 0 }, TOLERANCE));
  });

  test("carries the cloth with a moved pin and reports its pull without body contact", () => {
    const pinned: ISoftBodyIntegrator = external()(boundary(0, -2));
    let pull: IAutoMovieVector3 | undefined;
    let contacts: number = -1;
    let moments: number = -1;
    pinned.advance(
      boundary(1, -2, 9 / 8),
      {
        step: (_step, _positions, _velocities, loads): void => {
          pull = loads[1];
        },
        capsuleImpulses: (_step, impulses): void => {
          contacts = impulses.length;
        },
        capsuleSpatialImpulses: (_step, impulses): void => {
          moments = impulses.length;
        },
      },
      false,
    );
    const moved: IAutoMovieSoftBodyState = pinned.read();
    assert.ok(nclose(moved.positions[3]!, 9 / 8, TOLERANCE));
    assert.ok(nclose(moved.velocities[3]!, 0, TOLERANCE));
    assert.ok(moved.positions[0]! > 0);
    assert.ok(pull !== undefined && pull.x < 0);
    assert.deepEqual([contacts, moments], [0, 0]);
  });
});

test("reads domain rest, mass, anchor and solver inputs once during preparation across 10 vs 100 steps (#4838)", () => {
  const base: IAutoMovieSoftBodyDomain = sheet();
  let restReads: number = 0;
  let massReads: number = 0;
  let anchorReads: number = 0;
  let solverReads: number = 0;
  let latticeReads: number = 0;
  const observed: IAutoMovieSoftBodyDomain = {
    ...base,
    get lattice(): IAutoMovieSoftBodyDomain["lattice"] {
      ++latticeReads;
      return base.lattice;
    },
    get solver(): IAutoMovieSoftBodyDomain["solver"] {
      ++solverReads;
      return base.solver;
    },
    get rest(): IAutoMovieSoftBodyDomain["rest"] {
      ++restReads;
      return base.rest;
    },
    get mass(): IAutoMovieSoftBodyDomain["mass"] {
      ++massReads;
      return base.mass;
    },
    get anchors(): IAutoMovieSoftBodyDomain["anchors"] {
      ++anchorReads;
      return base.anchors;
    },
  };
  const begin: ReturnType<typeof prepareSoftBodyIntegrator> =
    prepareSoftBodyIntegrator(observed, null, undefined);
  const preparedCounts: readonly number[] = [
    restReads,
    massReads,
    anchorReads,
    solverReads,
    latticeReads,
  ];
  assert.ok(preparedCounts.every((c: number): boolean => c > 0));

  for (const steps of [10, 100]) {
    const run: ISoftBodyIntegrator = begin(null);
    for (let s: number = 0; s < steps; ++s) run.advance(null, null, s % 5 === 0);
    const state: IAutoMovieSoftBodyState = run.read();
    assert.equal(state.step, steps);
    assert.deepEqual(
      [restReads, massReads, anchorReads, solverReads, latticeReads],
      preparedCounts,
      `steps=${steps} must not re-read one-shot domain setup`,
    );
  }
});
