import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
