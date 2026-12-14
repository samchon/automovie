import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { fluidStateDigest } from "../fluid-digest/fluidStateDigest";
import { FOUNTAIN_LEDGER_DRAIN as DRAIN } from "../test/engine/FOUNTAIN_LEDGER_DRAIN";
import { FOUNTAIN_LEDGER_SOURCE as SOURCE } from "../test/engine/FOUNTAIN_LEDGER_SOURCE";
import { createFountainLedgerDomain as fountain } from "../test/engine/createFountainLedgerDomain";
import { flatBasin } from "../test/motions/flatBasin";
import { simulateFluidDomain } from "./simulateFluidDomain";

/** Unit cells in one row at dt = 0.1, g = 10, walled, over a level bed. */
function row(depth: number[], partial: Partial<IAutoMovieFluidDomain> = {}): IAutoMovieFluidDomain {
  return {
    version: 1,
    id: "pond",
    units: "meter",
    grid: { columns: depth.length, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: 0.1,
      gravity: 10,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 1,
      maxSteps: 10,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: depth.map(() => 0),
    depth,
    solid: depth.map(() => false),
    sources: [],
    drains: [],
    sprays: [],
    ...partial,
  };
}

test("returns the authored depths with still faces at step zero", () => {
  assert.deepEqual(simulateFluidDomain(row([1, 0.5]), 0), {
    domain: "pond",
    step: 0,
    time: 0,
    depth: [1, 0.5],
    velocityX: [0, 0, 0],
    velocityZ: [0, 0, 0, 0],
    volume: 1.5,
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  });
});

test("keeps a level walled lake still", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(row([1, 1]), 3);
  assert.deepEqual(state.depth, [1, 1]);
  assert.deepEqual(state.velocityX, [0, 0, 0]);
  assert.equal(state.time, 0.30000000000000004);
});

test("moves one upwind flux across a dam in one step", () => {
  // Face speed -dt g (0 - 1) = 1; flux = 1 * h_donor 1 * dz 1 * dt 0.1.
  const state: IAutoMovieFluidState = simulateFluidDomain(row([1, 0]), 1);
  assert.deepEqual(state.velocityX, [0, 1, 0]);
  assert.deepEqual(state.depth, [1 - 0.1, 0.1]);
  assert.equal(state.volume, 1 - 0.1 + 0.1);
});

test("spills over an open edge into the outflow ledger", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(
    row([1], { boundaries: { xMin: "wall", xMax: "open", zMin: "wall", zMax: "wall" } }),
    1,
  );
  assert.deepEqual(state.velocityX, [0, 1]);
  assert.deepEqual(state.depth, [1 - 0.1]);
  assert.equal(state.outflowVolume, 0.1);
});

test("blocks faces touching a solid cell", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(
    row([1, 0], { solid: [false, true] }),
    1,
  );
  assert.deepEqual(state.velocityX, [0, 0, 0]);
  assert.deepEqual(state.depth, [1, 0]);
});

test("adds a source only on steps that start inside its window", () => {
  // Steps start at 0 and 0.1; the window [0, 0.1) admits the first only.
  const state: IAutoMovieFluidState = simulateFluidDomain(
    row([1], { sources: [{ id: "tap", column: 0, row: 0, flowRate: 0.5, start: 0, end: 0.1 }] }),
    2,
  );
  assert.equal(state.sourceVolume, 0.5 * 0.1);
  assert.deepEqual(state.depth, [1 + 0.5 * 0.1]);
});

test("drains only above the sill, scaled down to the held volume", () => {
  const drain = { id: "plug", column: 0, row: 0, flowRate: 0.5, start: 0, end: null };
  assert.deepEqual(simulateFluidDomain(row([1], { drains: [{ ...drain, sillLevel: 1 }] }), 1).depth, [1]);
  const drained: IAutoMovieFluidState = simulateFluidDomain(
    row([1], { drains: [{ ...drain, sillLevel: 0 }] }),
    1,
  );
  assert.deepEqual(drained.depth, [1 - 0.5 * 0.1]);
  assert.equal(drained.drainVolume, 0.5 * 0.1);
  // A 2 m³ request against 1 m³ held is scaled by one half and empties the cell.
  const emptied: IAutoMovieFluidState = simulateFluidDomain(
    row([1], { drains: [{ ...drain, flowRate: 20, sillLevel: 0 }] }),
    1,
  );
  assert.deepEqual(emptied.depth, [0]);
  assert.equal(emptied.drainVolume, 1);
});

test("refuses a fractional, negative or over-budget step", () => {
  for (const step of [-1, 1.5])
    assert.throws(() => simulateFluidDomain(row([1]), step), {
      message: `fluid domain "pond" cannot be seeked to step ${step}: an absolute step must be a non-negative integer`,
    });
  assert.throws(() => simulateFluidDomain(row([1]), 11), {
    message: 'fluid domain "pond" cannot be seeked to step 11: the declared budget stops at 10',
  });
});

const STEPS: number = 400;
const DT: number = fountain({}).solver.fixedStepDuration;
const ONE_SECOND: number = Math.round(1 / DT);
const near = (actual: number, expected: number, tolerance: number): void => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);

test("closes a 6 x 6 circulation's volume with its source and drain and books no walled outflow", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(fountain({ sources: [SOURCE], drains: [DRAIN] }), STEPS);
  // 36 half-metre cells (0.25 m^2 each) at 0.25 m depth.
  near(state.volume, 36 * 0.25 * 0.25 + state.sourceVolume - state.drainVolume, 1e-9);
  assert.ok(Object.is(state.outflowVolume, 0));
  near(state.sourceVolume, SOURCE.flowRate * DT * STEPS, 1e-12);
  assert.ok(state.drainVolume > 0);
});

test("books no drain over a sill above the water while the source still delivers", () => {
  const state: IAutoMovieFluidState = simulateFluidDomain(fountain({ sources: [SOURCE], drains: [{ ...DRAIN, sillLevel: 0.5 }] }), STEPS);
  assert.ok(Object.is(state.drainVolume, 0));
  assert.ok(state.sourceVolume > 0);
});

test("books nothing from a source or drain after its window closes or before it opens", () => {
  const source = fountain({ sources: [{ ...SOURCE, end: 1 }] });
  const sourceAtClose: IAutoMovieFluidState = simulateFluidDomain(source, ONE_SECOND);
  assert.ok(sourceAtClose.sourceVolume > 0);
  assert.ok(Object.is(simulateFluidDomain(source, STEPS).sourceVolume, sourceAtClose.sourceVolume));
  assert.ok(Object.is(simulateFluidDomain(fountain({ sources: [{ ...SOURCE, start: 1_000 }] }), STEPS).sourceVolume, 0));
  const drain = fountain({ drains: [{ ...DRAIN, end: 1 }] });
  const drainAtClose: IAutoMovieFluidState = simulateFluidDomain(drain, ONE_SECOND);
  assert.ok(drainAtClose.drainVolume > 0);
  assert.ok(Object.is(simulateFluidDomain(drain, STEPS).drainVolume, drainAtClose.drainVolume));
  assert.ok(Object.is(simulateFluidDomain(fountain({ drains: [{ ...DRAIN, start: 1_000 }] }), STEPS).drainVolume, 0));
});

test("keeps an over-eager drain's one-cell sump exactly empty after it is drained", () => {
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
    const state: IAutoMovieFluidState = simulateFluidDomain(sump, step);
    assert.ok(Object.is(state.depth[0], 0), `step ${step} depth`);
    assert.ok(Object.is(state.drainVolume, 0.5), `step ${step} drain`);
  }
});

/** A disturbed 6 x 4 basin with a live jet, return and drag, capped at step 64. */
function seekable(): IAutoMovieFluidDomain {
  const depth: number[] = new Array<number>(24).fill(0.25);
  depth[9] = 0.5;
  return flatBasin({
    columns: 6,
    rows: 4,
    depth: 0.25,
    overrides: {
      id: "seekable",
      depth,
      solver: { fixedStepDuration: 0.015625, gravity: 8, drag: 0.5, dryDepth: 0, referenceDepth: 0.5, maxSteps: 64 },
      sources: [{ id: "jet", column: 1, row: 1, flowRate: 0.05, start: 0, end: null }],
      drains: [{ id: "return", column: 4, row: 2, flowRate: 0.02, sillLevel: 0.1, start: 0, end: null }],
    },
  });
}

test("returns the same state for a step regardless of earlier requests and repeats bit-exactly", () => {
  const domain: IAutoMovieFluidDomain = seekable();
  const digestAt = (step: number): string => fluidStateDigest(simulateFluidDomain(domain, step));
  const ascending: string[] = Array.from({ length: 17 }, (_: unknown, step: number): string => digestAt(step));
  assert.equal(new Set(ascending).size, ascending.length, "every step moves the state");
  for (const step of [13, 0, 7, 16, 2, 11, 4, 9, 15, 1, 6, 12, 3, 10, 5, 8, 14]) assert.equal(digestAt(step), ascending[step]);
  assert.deepEqual(simulateFluidDomain(domain, 40), simulateFluidDomain(domain, 40));
  assert.equal(simulateFluidDomain(domain, 64).step, 64);
});

test("refuses the first step whose face velocity overflows", () => {
  // dt g 1 / 1e-310 exceeds binary64.
  assert.throws(
    () =>
      simulateFluidDomain(
        row([1, 0], { grid: { columns: 2, rows: 1, cellX: 1e-310, cellZ: 1, origin: { x: 0, y: 0, z: 0 } } }),
        1,
      ),
    { message: 'fluid domain "pond" overflowed binary64 at step 1' },
  );
});
