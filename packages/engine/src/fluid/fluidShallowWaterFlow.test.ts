import type { IAutoMovieFluidDomain, IAutoMovieFluidState } from "@automovie/interface";

import { flatBasin } from "../../../../tooling/test-runner/src/support/motions/flatBasin";
import { fluidDomain } from "../../../../tooling/test-runner/src/support/motions/fluidDomain";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFluid } from "./AutoMovieEngineFluid";

/** A one-row solver clock of 1/64 s under g = 8 and no drag. */
function solver(referenceDepth: number, dryDepth: number = 0): IAutoMovieFluidDomain["solver"] {
  return { fixedStepDuration: 0.015625, gravity: 8, drag: 0, dryDepth, referenceDepth, maxSteps: 5_000 };
}

/** States of a domain at the given absolute steps. */
function at(domain: IAutoMovieFluidDomain, steps: number[]): IAutoMovieFluidState[] {
  return steps.map((step: number): IAutoMovieFluidState => AutoMovieEngineFluid.simulateFluidDomain(domain, step));
}

/** Whether every depth is nonnegative. */
function wet(state: IAutoMovieFluidState): boolean {
  return state.depth.every((value: number): boolean => value >= 0);
}

describe("AutoMovieEngineFluid.simulateFluidDomain flow", () => {
  it("pins every wall face and keeps a symmetric slosh exactly mirrored", () => {
    const depth: number[] = new Array<number>(8).fill(0.25);
    depth[3] = depth[4] = 0.5;
    const domain = flatBasin({ columns: 8, rows: 1, depth: 0.25, overrides: { id: "sloshing", depth } });
    const authored: number = depth.reduce((sum, value) => sum + value * domain.grid.cellX * domain.grid.cellZ, 0);
    const states = at(domain, [40, 160, 400]);
    for (const state of states) {
      assert.ok(Object.is(state.velocityX[0], 0) && Object.is(state.velocityX.at(-1), 0));
      assert.ok(state.velocityZ.every((value: number): boolean => value === 0));
      assert.deepEqual([state.sourceVolume, state.drainVolume, state.outflowVolume], [0, 0, 0]);
      assert.ok(nclose(state.volume, authored, 1e-12));
      // Opposite gradients and paired fluxes keep the authored mirror bit-exact.
      assert.deepEqual(state.depth, [...state.depth].reverse());
    }
    assert.ok(states[0]!.depth.some((value: number, i: number): boolean => value !== depth[i]), "the field moved");
  });

  it("spills an upper pool over a 1 m bed ledge by its free-surface head", () => {
    const ledge = (overrides: Partial<IAutoMovieFluidDomain> = {}): IAutoMovieFluidDomain =>
      flatBasin({
        columns: 6,
        rows: 1,
        depth: 0,
        overrides: {
          id: "water-wall",
          bed: [1, 1, 1, 0, 0, 0],
          depth: [0.5, 0.5, 0.5, 0, 0, 0],
          solid: new Array<boolean>(6).fill(false),
          solver: solver(1.5),
          ...overrides,
        },
      });
    // Three 0.5 m x 0.25 m cells at 0.5 m depth.
    const authored: number = 3 * 0.5 * 0.25;
    const states = at(ledge(), [1, 60, 400]);
    const last = states.at(-1)!;
    assert.ok(last.depth[3]! > 0 && last.depth[5]! > 0);
    assert.ok(last.depth[0]! < 0.5);
    assert.ok(last.velocityX[3]! > 0, "the lip velocity points downhill");
    for (const state of states) {
      assert.ok(nclose(state.volume, authored, 1e-12));
      assert.ok(wet(state));
    }
    assert.ok(Object.is(last.outflowVolume, 0));
    assert.throws(
      () => AutoMovieEngineFluid.simulateFluidDomain(ledge({ bed: [Infinity, 1, 1, 0, 0, 0] }), 8),
      (error: unknown): boolean =>
        error instanceof Error &&
        error.message.includes("water-wall") &&
        error.message.includes("overflowed binary64 at step 1"),
    );
  });

  it("holds a lake at rest over an uneven bed exactly and moves it one drop out of level", () => {
    const BED: number[] = [0, 0, 0.25, 0.5, 0, 0.25, 0.5, 0.75, 0.25, 0.5, 0.75, 0.75, 0.5, 0.75, 0.75, 0.75];
    // A common free surface at 0.5 m; tied or higher shore stays dry.
    const DEPTH: number[] = BED.map((bed: number): number => (bed < 0.5 ? 0.5 - bed : 0));
    const pond = (depth: number[]): IAutoMovieFluidDomain =>
      fluidDomain({
        id: "still-pond",
        grid: { columns: 4, rows: 4, cellX: 0.5, cellZ: 0.5, origin: { x: 0, y: 0, z: 0 } },
        solver: solver(0.5),
        bed: BED,
        depth,
        solid: new Array<boolean>(16).fill(false),
      });
    const settled = AutoMovieEngineFluid.simulateFluidDomain(pond(DEPTH), 300);
    assert.deepEqual(settled.depth, DEPTH);
    assert.ok(settled.velocityX.every((value: number): boolean => Object.is(value, 0)));
    assert.ok(settled.velocityZ.every((value: number): boolean => Object.is(value, 0)));
    // Hand sum of the wet depths times 0.25 m^2.
    assert.deepEqual(
      [settled.volume, settled.outflowVolume, settled.sourceVolume, settled.drainVolume],
      [0.5625, 0, 0, 0],
    );
    const tilted: number[] = DEPTH.slice();
    tilted[0] = DEPTH[0]! + 0.0625;
    const disturbed = AutoMovieEngineFluid.simulateFluidDomain(pond(tilted), 1);
    assert.notDeepEqual(disturbed.depth, tilted);
    assert.ok(disturbed.velocityX.some((value: number): boolean => value !== 0));
    assert.ok(disturbed.velocityZ.some((value: number): boolean => value !== 0));
  });

  it("wets reachable dry cells, keeps a raised shore dry and honours the dry-depth threshold", () => {
    const strand = (bed: number[], depth: number[], dryDepth: number = 0): IAutoMovieFluidDomain =>
      flatBasin({
        columns: bed.length,
        rows: 1,
        depth: 0,
        overrides: { id: "strand", bed, depth, solid: new Array<boolean>(bed.length).fill(false), solver: solver(1, dryDepth) },
      });
    const states = at(strand([0, 0, 0, 0], [0.5, 0, 0, 0]), [1, 20, 120, 600]);
    assert.ok(states.at(-1)!.depth.every((value: number): boolean => value > 0));
    assert.ok(nclose(states.at(-1)!.volume, 0.5 * 0.25, 1e-12));
    assert.ok(states.every(wet));

    const stepped = AutoMovieEngineFluid.simulateFluidDomain(strand([0, 0, 2, 2], [0.5, 0.5, 0, 0]), 600);
    assert.ok(Object.is(stepped.depth[2], 0) && Object.is(stepped.depth[3], 0));
    assert.ok(Object.is(stepped.velocityX[2], 0));
    assert.ok(nclose(stepped.volume, 0.25, 1e-12));

    // A 0.05 m film under a 0.1 m threshold receives but does not pass water.
    const filmed = AutoMovieEngineFluid.simulateFluidDomain(strand([0, 0, 0, 0], [0.5, 0.05, 0, 0], 0.1), 1);
    assert.ok(filmed.depth[1]! > 0.05);
    assert.ok(Object.is(filmed.depth[2], 0));
    assert.ok(Object.is(filmed.velocityX[2], 0));
  });

  it("drains an open rim with a closed ledger while its walled twin holds still", () => {
    const spillway = (open: boolean): IAutoMovieFluidDomain =>
      flatBasin({
        columns: 8,
        rows: 2,
        depth: 0.5,
        overrides: {
          id: open ? "spillway" : "tank",
          boundaries: { xMin: "wall", xMax: open ? "open" : "wall", zMin: "wall", zMax: "wall" },
        },
      });
    const open = spillway(true);
    const authored: number = open.depth.reduce((sum, value) => sum + value * open.grid.cellX * open.grid.cellZ, 0);
    assert.ok(nclose(authored, 2, 1e-12));
    const states = at(open, [1, 40, 200, 600]);
    const last = states.at(-1)!;
    assert.ok(last.volume < authored * 0.5);
    assert.ok(last.outflowVolume > 0);
    for (const state of states) {
      assert.ok(nclose(state.volume, authored + state.sourceVolume - state.drainVolume - state.outflowVolume, 1e-9));
      assert.ok(Object.is(state.sourceVolume, 0) && Object.is(state.drainVolume, 0));
      assert.ok(wet(state));
    }
    const walled = AutoMovieEngineFluid.simulateFluidDomain(spillway(false), 600);
    assert.ok(Object.is(walled.outflowVolume, 0));
    assert.ok(nclose(walled.volume, authored, 1e-12));
    assert.ok(walled.depth.every((value: number): boolean => value === 0.5));
  });

  it("keeps a solid pillar dry with still faces while a jet flows round it", () => {
    const side: number = 6;
    const row: number = 3;
    const column: number = 3;
    const pillar: number = row * side + column;
    const solid: boolean[] = new Array<boolean>(side * side).fill(false);
    solid[pillar] = true;
    const depth: number[] = new Array<number>(side * side).fill(0.25);
    depth[pillar] = 0;
    const domain = flatBasin({
      columns: side,
      rows: side,
      depth: 0.25,
      overrides: {
        id: "pillared-pond",
        solid,
        depth,
        sources: [{ id: "inlet", column: 0, row, flowRate: 0.05, start: 0, end: null }],
      },
    });
    const authored: number = depth.reduce((sum, value) => sum + value * 0.25, 0);
    const states = at(domain, [1, 60, 400]);
    for (const state of states) {
      assert.ok(Object.is(state.depth[pillar], 0));
      // West, east, south and north faces of the pillar.
      assert.ok(Object.is(state.velocityX[row * (side + 1) + column], 0));
      assert.ok(Object.is(state.velocityX[row * (side + 1) + column + 1], 0));
      assert.ok(Object.is(state.velocityZ[row * side + column], 0));
      assert.ok(Object.is(state.velocityZ[(row + 1) * side + column], 0));
      assert.ok(nclose(state.volume, authored + state.sourceVolume - state.drainVolume, 1e-9));
    }
    const last = states.at(-1)!;
    assert.ok(last.depth[pillar + 1]! > 0.25, "water reaches the cell behind");
    assert.ok(Object.is(last.outflowVolume, 0));
  });

  it("circulates a symmetric channel round a dry island from feed to a sill-gated return", () => {
    const side: number = 7;
    const mid: number = 3;
    const solid: boolean[] = new Array<boolean>(side * side).fill(false);
    const depth: number[] = new Array<number>(side * side).fill(0.25);
    for (let row: number = 2; row <= 4; ++row)
      for (let column: number = 2; column <= 4; ++column) {
        solid[row * side + column] = true;
        depth[row * side + column] = 0;
      }
    const domain = flatBasin({
      columns: side,
      rows: side,
      depth: 0.25,
      overrides: {
        id: "courtyard-channel",
        solid,
        depth,
        solver: { ...solver(0.5), drag: 0.25 },
        sources: [{ id: "feed", column: 0, row: mid, flowRate: 0.04, start: 0, end: null }],
        drains: [
          { id: "return", column: side - 1, row: mid, flowRate: 0.04, sillLevel: 0.25, start: 0, end: null },
        ],
      },
    });
    const authored: number = depth.reduce((sum, value) => sum + value * 0.25, 0);
    const states = at(domain, [40, 200, 800]);
    const last = states.at(-1)!;
    assert.ok(last.depth[mid * side + side - 2]! > 0.25);
    assert.ok(last.drainVolume > 0);
    assert.ok(last.velocityZ.some((value: number): boolean => value !== 0));
    assert.ok(last.velocityX.some((value: number): boolean => value !== 0));
    assert.ok(Object.is(last.depth[mid * side + mid], 0));
    for (const state of states) {
      for (let row: number = 0; row < side; ++row)
        for (let column: number = 0; column < side; ++column)
          assert.ok(Object.is(state.depth[row * side + column], state.depth[(side - 1 - row) * side + column]));
      assert.ok(nclose(state.volume, authored + state.sourceVolume - state.drainVolume, 1e-9));
    }
    assert.ok(Object.is(last.outflowVolume, 0));
  });
});
