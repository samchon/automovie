import { FOUNTAIN_LEDGER_DRAIN as DRAIN } from "../../../../tooling/test-runner/src/support/engine/FOUNTAIN_LEDGER_DRAIN";
import { FOUNTAIN_LEDGER_SOURCE as SOURCE } from "../../../../tooling/test-runner/src/support/engine/FOUNTAIN_LEDGER_SOURCE";
import { createFountainLedgerDomain as fountain } from "../../../../tooling/test-runner/src/support/engine/createFountainLedgerDomain";
import { flatBasin } from "../../../../tooling/test-runner/src/support/motions/flatBasin";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFluid } from "./AutoMovieEngineFluid";

const STEPS: number = 400;
const DT: number = fountain({}).solver.fixedStepDuration;
const ONE_SECOND: number = Math.round(1 / DT);

describe("AutoMovieEngineFluid ledgers", () => {
  it("closes a 6 x 6 circulation's volume with its source and drain and books no walled outflow", () => {
    const running = fountain({ sources: [SOURCE], drains: [DRAIN] });
    const state = AutoMovieEngineFluid.simulateFluidDomain(running, STEPS);
    // 36 half-metre cells (0.25 m^2 each) at 0.25 m depth.
    const authored: number = 36 * 0.25 * 0.25;
    assert.ok(nclose(state.volume, authored + state.sourceVolume - state.drainVolume, 1e-9));
    assert.ok(Object.is(state.outflowVolume, 0));
    assert.ok(nclose(state.sourceVolume, SOURCE.flowRate * DT * STEPS, 1e-12));
    assert.ok(state.drainVolume > 0);
  });

  it("books no drain over a sill above the water while the source still delivers", () => {
    const state = AutoMovieEngineFluid.simulateFluidDomain(
      fountain({ sources: [SOURCE], drains: [{ ...DRAIN, sillLevel: 0.5 }] }),
      STEPS,
    );
    assert.ok(Object.is(state.drainVolume, 0));
    assert.ok(state.sourceVolume > 0);
  });

  it("gates a source by its window: nothing after closing, nothing before opening", () => {
    const windowed = fountain({ sources: [{ ...SOURCE, end: 1 }] });
    const atClose = AutoMovieEngineFluid.simulateFluidDomain(windowed, ONE_SECOND);
    const later = AutoMovieEngineFluid.simulateFluidDomain(windowed, STEPS);
    const notYet = AutoMovieEngineFluid.simulateFluidDomain(fountain({ sources: [{ ...SOURCE, start: 1_000 }] }), STEPS);
    assert.ok(atClose.sourceVolume > 0);
    assert.ok(Object.is(later.sourceVolume, atClose.sourceVolume));
    assert.ok(Object.is(notYet.sourceVolume, 0));
  });

  it("gates a drain by its window: nothing after closing, nothing before opening", () => {
    const windowed = fountain({ drains: [{ ...DRAIN, end: 1 }] });
    const atClose = AutoMovieEngineFluid.simulateFluidDomain(windowed, ONE_SECOND);
    const later = AutoMovieEngineFluid.simulateFluidDomain(windowed, STEPS);
    const notYet = AutoMovieEngineFluid.simulateFluidDomain(fountain({ drains: [{ ...DRAIN, start: 1_000 }] }), STEPS);
    assert.ok(atClose.drainVolume > 0);
    assert.ok(Object.is(later.drainVolume, atClose.drainVolume));
    assert.ok(Object.is(notYet.drainVolume, 0));
  });

  it("limits an over-eager drain to the water a one-cell sump holds", () => {
    // 0.5 m^3 in a 1 m x 1 m cell against a 64 m^3/s drain.
    const sump = flatBasin({
      columns: 1,
      rows: 1,
      depth: 0.5,
      overrides: {
        id: "sump",
        grid: { columns: 1, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
        drains: [{ id: "sump-drain", column: 0, row: 0, flowRate: 64, sillLevel: 0, start: 0, end: null }],
      },
    });
    for (const step of [1, 200]) {
      const state = AutoMovieEngineFluid.simulateFluidDomain(sump, step);
      assert.ok(Object.is(state.depth[0], 0), `step ${step} depth`);
      assert.ok(Object.is(state.drainVolume, 0.5), `step ${step} drain`);
    }
  });
});
