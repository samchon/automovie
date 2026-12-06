import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sampleFluidSpray } from "./sampleFluidSpray";

/** A straight-up fountain of two particles a second living one second. */
const fountain: IAutoMovieFluidSpray = {
  id: "jet",
  column: 0,
  row: 0,
  rate: 2,
  lifetime: 1,
  speed: 4,
  direction: { x: 0, y: 3, z: 0 },
  spread: 0,
  size: 0.02,
  seed: 7,
  maxParticles: 10,
  lodDistance: 5,
};

/** One 2 m cell from the origin over a bed at 0.5, under g = 10. */
function basin(sprays: IAutoMovieFluidSpray[]): IAutoMovieFluidDomain {
  return {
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
    sprays,
  };
}

function solved(domain: string = "pond"): IAutoMovieFluidState {
  return {
    domain,
    step: 2,
    time: 1,
    depth: [0.25],
    velocityX: [0, 0],
    velocityZ: [0, 0],
    volume: 1,
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
}

test("places live particles ballistically from the current free surface", () => {
  // At t = 1 the live indices are 1 and 2; index 1 is 0.5 s old:
  // y = 0.75 + 4 * 0.5 - 5 * 0.5², and index 2 is just born at the nozzle.
  assert.deepEqual(sampleFluidSpray({ domain: basin([fountain]), state: solved() }), {
    step: 2,
    time: 1,
    particles: [
      { spray: "jet", index: 1, position: { x: 1, y: 1.5, z: 1 }, size: 0.02, ageRatio: 0.5 },
      { spray: "jet", index: 2, position: { x: 1, y: 0.75, z: 1 }, size: 0.02, ageRatio: 0 },
    ],
  });
});

test("keeps every second index beyond one LOD distance", () => {
  // stride = 1 + floor(5 / 5) = 2 keeps index 2 only.
  const sample = sampleFluidSpray({ domain: basin([fountain]), state: solved(), cameraDistance: 5 });
  assert.deepEqual(sample.particles.map((particle) => particle.index), [2]);
});

test("emits per emitter in declaration order and nothing without emitters", () => {
  const sample = sampleFluidSpray({
    domain: basin([fountain, { ...fountain, id: "mist", maxParticles: 1 }]),
    state: solved(),
  });
  assert.deepEqual(
    sample.particles.map((particle) => [particle.spray, particle.index]),
    [["jet", 1], ["jet", 2], ["mist", 2]],
  );
  assert.deepEqual(sampleFluidSpray({ domain: basin([]), state: solved() }).particles, []);
});

test("refuses a state of another domain", () => {
  assert.throws(() => sampleFluidSpray({ domain: basin([]), state: solved("lake") }), {
    message: 'fluid domain "pond" cannot sample spray from a state of "lake"',
  });
});
