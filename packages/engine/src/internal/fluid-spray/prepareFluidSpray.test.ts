import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFluidSpray } from "./prepareFluidSpray";

/** A straight-up fountain of two particles a second living one second. */
const fountain: IAutoMovieFluidSpray = {
  id: "jet",
  column: 0,
  row: 0,
  rate: 2,
  lifetime: 1,
  speed: 4,
  direction: { x: 0, y: 1, z: 0 },
  spread: 0,
  size: 0.02,
  seed: 7,
  maxParticles: 10,
  lodDistance: 5,
};

const basin: IAutoMovieFluidDomain = {
  version: 1,
  id: "pond",
  units: "meter",
  grid: { columns: 1, rows: 1, cellX: 2, cellZ: 2, origin: { x: 0, y: 0, z: 0 } },
  solver: {
    fixedStepDuration: 0.5,
    gravity: 10,
    drag: 0,
    dryDepth: 0,
    referenceDepth: 1,
    maxSteps: 10,
  },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0.5],
  depth: [0.25],
  solid: [false],
  sources: [],
  drains: [],
  sprays: [fountain],
};

function solved(time: number, depth: number, domain: string = "pond"): IAutoMovieFluidState {
  return {
    domain,
    step: time * 2,
    time,
    depth: [depth],
    velocityX: [0, 0],
    velocityZ: [0, 0],
    volume: 1,
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
}

test("reads each state's own time and depth, in any order", () => {
  const read = prepareFluidSpray(basin);
  // At t = 0.5 indices 0 and 1 live over a nozzle at 0.5 + 0.5; index 0 is
  // 0.5 s old: y = 1 + 4 * 0.5 - 5 * 0.5².
  assert.deepEqual(read(solved(0.5, 0.5)), {
    step: 1,
    time: 0.5,
    particles: [
      { spray: "jet", index: 0, position: { x: 1, y: 1.75, z: 1 }, size: 0.02, ageRatio: 0.5 },
      { spray: "jet", index: 1, position: { x: 1, y: 1, z: 1 }, size: 0.02, ageRatio: 0 },
    ],
  });
  assert.deepEqual(
    read(solved(1, 0.25)).particles.map((particle) => particle.position.y),
    [1.5, 0.75],
  );
});

test("defaults the camera distance to zero and strides beyond the LOD distance", () => {
  const read = prepareFluidSpray(basin);
  assert.equal(read(solved(1, 0.25)).particles.length, 2);
  assert.equal(read(solved(1, 0.25), -3).particles.length, 2);
  assert.deepEqual(read(solved(1, 0.25), 10).particles.map((particle) => particle.index), []);
});

test("refuses a state of another domain on read", () => {
  assert.throws(() => prepareFluidSpray(basin)(solved(1, 0.25, "lake")), {
    message: 'fluid domain "pond" cannot sample spray from a state of "lake"',
  });
});
