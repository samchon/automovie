import type { IAutoMovieFluidDomain, IAutoMovieFluidSpray, IAutoMovieFluidState } from "@automovie/interface";

import { basinEnvironment } from "../../../../tooling/test-runner/src/support/motions/basinEnvironment";
import { flatBasin } from "../../../../tooling/test-runner/src/support/motions/flatBasin";
import { fluidDomain } from "../../../../tooling/test-runner/src/support/motions/fluidDomain";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFluid } from "./AutoMovieEngineFluid";

/** A domain with the given clock, wave and spacing scales. */
function scaled(
  dt: number,
  gravity: number,
  depth: number,
  cellX: number,
  cellZ: number,
): IAutoMovieFluidDomain {
  const base: IAutoMovieFluidDomain = fluidDomain();
  return fluidDomain({
    grid: { ...base.grid, cellX, cellZ },
    solver: {
      ...base.solver,
      fixedStepDuration: dt,
      gravity,
      referenceDepth: depth,
    },
  });
}

describe("AutoMovieEngineFluid.fluidCourantNumber", () => {
  it("is dt sqrt(g h) times the reciprocal cell norm and linear in the step", () => {
    // 0.125 * sqrt(8 * 2) * sqrt(1 + 1) = sqrt(2) / 2.
    assert.ok(
      nclose(AutoMovieEngineFluid.fluidCourantNumber(scaled(0.125, 8, 2, 1, 1)), Math.SQRT2 / 2, 1e-15),
    );
    assert.ok(
      nclose(AutoMovieEngineFluid.fluidCourantNumber(scaled(1 / 16, 8, 2, 1, 1)), Math.SQRT2 / 4, 1e-15),
    );
  });

  it("keeps the ordinary product order at the unit threshold", () => {
    const onLimit: number = 1 / (4 * Math.SQRT2);
    const cases: [number, number][] = [
      [onLimit - Number.EPSILON / 8, 1 - Number.EPSILON],
      [onLimit, 1],
      [onLimit + Number.EPSILON / 8, 1 + Number.EPSILON],
    ];
    for (const [dt, expected] of cases)
      assert.equal(AutoMovieEngineFluid.fluidCourantNumber(scaled(dt, 8, 2, 1, 1)), expected);
  });

  it("cancels extreme clock, wave and spacing scales by binary exponents", () => {
    const tiny: number = Number.MIN_VALUE;
    const huge: number = Number.MAX_VALUE;
    const cases: [string, [number, number, number, number, number], number][] = [
      ["narrow mixed grid", [2, 1e-200, 1e-200, 1e-200, 1], 2],
      ["wide square grid", [0.5, 1e200, 1e200, 1e200, 1e200], Math.SQRT2 / 2],
      ["subnormal operands", [0.5, tiny, tiny, tiny, tiny], Math.SQRT2 / 2],
      ["clock and wave product", [huge, 4, 4, huge, huge], 4 * Math.SQRT2],
      ["gravity and depth product", [1 / 64, 1e200, 1e200, 1, 1], (1e200 * Math.SQRT2) / 64],
    ];
    for (const [title, input, expected] of cases) {
      const domain: IAutoMovieFluidDomain = scaled(...input);
      assert.ok(nclose(AutoMovieEngineFluid.fluidCourantNumber(domain), expected, expected * 1e-15), title);
      assert.ok(nclose(AutoMovieEngineFluid.fluidDomainBudget(domain).courant, expected, expected * 1e-15), title);
    }
  });

  it("rounds the final range to subnormal, zero or infinity", () => {
    const tiny: number = Number.MIN_VALUE;
    const huge: number = Number.MAX_VALUE;
    assert.equal(AutoMovieEngineFluid.fluidCourantNumber(scaled(tiny, 1, 1, 1, huge)), tiny);
    assert.equal(AutoMovieEngineFluid.fluidCourantNumber(scaled(tiny, 1, 1, huge, huge)), 0);
    assert.equal(AutoMovieEngineFluid.fluidCourantNumber(scaled(huge, huge, huge, 1, 1)), Infinity);
  });
});

describe("AutoMovieEngineFluid.fluidDomainBudget", () => {
  it("counts the cells, faces, state bytes and worst-case updates of a 2 x 1 grid", () => {
    const budget = AutoMovieEngineFluid.fluidDomainBudget(fluidDomain());
    // 2 cells; (2 + 1) * 1 x-faces and 2 * (1 + 1) z-faces; 8 bytes each.
    assert.deepEqual(
      [
        budget.domain,
        budget.cells,
        budget.faces,
        budget.stateBytes,
        budget.maxSteps,
        budget.worstCaseCellUpdates,
        budget.sprayParticleCap,
      ],
      ["pond", 2, 7, 72, 1000, 2000, 0],
    );
  });

  it("states a 6 x 4 basin's cost and sums its emitters' spray caps", (): void => {
    const domain = flatBasin({
      columns: 6,
      rows: 4,
      depth: 0.25,
      overrides: { id: "budgeted", sprays: [emitter("mist", 128), emitter("veil", 64)] },
    });
    const budget = AutoMovieEngineFluid.fluidDomainBudget(domain);
    // 24 cells; 7 * 4 x-faces and 6 * 5 z-faces.
    assert.deepEqual(
      [
        budget.domain,
        budget.cells,
        budget.faces,
        budget.stateBytes,
        budget.maxSteps,
        budget.worstCaseCellUpdates,
        budget.sprayParticleCap,
      ],
      ["budgeted", 24, 58, 8 * (24 + 58), domain.solver.maxSteps, 24 * domain.solver.maxSteps, 192],
    );
    const { fixedStepDuration: dt, gravity, referenceDepth } = domain.solver;
    const { cellX, cellZ } = domain.grid;
    const courant: number =
      dt * Math.sqrt(gravity * referenceDepth) * Math.sqrt(1 / (cellX * cellX) + 1 / (cellZ * cellZ));
    assert.equal(budget.courant, courant);
    assert.equal(AutoMovieEngineFluid.fluidCourantNumber(domain), courant);
    assert.ok(budget.courant <= 1);
  });
});

describe("AutoMovieEngineFluid.fluidStateDigest", () => {
  it("is eight hex digits, stable for a replay and sensitive to one ulp and one step", () => {
    const domain = flatBasin({ columns: 6, rows: 4, depth: 0.25 });
    const state = AutoMovieEngineFluid.simulateFluidDomain(domain, 12);
    const digest: string = AutoMovieEngineFluid.fluidStateDigest(state);
    assert.match(digest, /^[0-9a-f]{8}$/);
    assert.equal(AutoMovieEngineFluid.fluidStateDigest(AutoMovieEngineFluid.simulateFluidDomain(domain, 12)), digest);
    const nudged: IAutoMovieFluidState = {
      ...state,
      depth: state.depth.map((value: number, index: number): number =>
        index === 5 ? value + Number.EPSILON * value : value,
      ),
    };
    assert.notEqual(AutoMovieEngineFluid.fluidStateDigest(nudged), digest);
    assert.notEqual(AutoMovieEngineFluid.fluidStateDigest(AutoMovieEngineFluid.simulateFluidDomain(domain, 13)), digest);
  });
});

describe("AutoMovieEngineFluid.validateWaterFeatures", () => {
  it("admits empty feature and domain lists", () => {
    assert.ok(
      AutoMovieEngineFluid.validateWaterFeatures({ environment: basinEnvironment(), features: [], domains: [] }).success,
    );
  });
});

describe("AutoMovieEngineFluid.simulateFluidDomain", () => {
  // Two cells, dx = dz = 1, g = 8, dt = 1/8, walls, h = [1.5, 0.5] on a flat bed.
  it("starts from the authored state at rest", () => {
    const initial = AutoMovieEngineFluid.simulateFluidDomain(fluidDomain(), 0);
    assert.deepEqual(
      [initial.depth, initial.velocityX, initial.velocityZ, initial.volume, initial.time],
      [[1.5, 0.5], [0, 0, 0], [0, 0, 0, 0], 2, 0],
    );
  });

  it("matches the hand-computed momentum and upwind flux of the first two steps", () => {
    // Step 1: u = -dt g (0.5 - 1.5) = 1; Q = u h dz dt = 0.1875 from the deeper cell.
    const first = AutoMovieEngineFluid.simulateFluidDomain(fluidDomain(), 1);
    assert.deepEqual(
      [first.depth, first.velocityX, first.velocityZ, first.volume, first.time],
      [[1.3125, 0.6875], [0, 1, 0], [0, 0, 0, 0], 2, 0.125],
    );
    // Step 2: u = 1 - dt g (0.6875 - 1.3125) = 1.625; Q = 1.625 * 1.3125 / 8.
    const second = AutoMovieEngineFluid.simulateFluidDomain(fluidDomain(), 2);
    assert.deepEqual(
      [second.depth, second.velocityX, second.volume],
      [[1.0458984375, 0.9541015625], [0, 1.625, 0], 2],
    );
    assert.deepEqual(
      [second.sourceVolume, second.drainVolume, second.outflowVolume, second.domain, second.step],
      [0, 0, 0, "pond", 2],
    );
  });
});

/** A valid emitter with the given identity and particle cap. */
function emitter(id: string, maxParticles: number): IAutoMovieFluidSpray {
  return {
    id,
    column: 0,
    row: 0,
    rate: 8,
    lifetime: 1,
    speed: 2,
    direction: { x: 0, y: 1, z: 0 },
    spread: 0,
    size: 0.05,
    seed: 1,
    maxParticles,
    lodDistance: 10,
  };
}
