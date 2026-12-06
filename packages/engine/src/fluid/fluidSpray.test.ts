import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { fluidDomain } from "../../../../tooling/test-runner/src/support/motions/fluidDomain";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFluid } from "./AutoMovieEngineFluid";

// 8 particles per second for 1 s from the centre of cell (1, 1), straight up at 4 m/s.
const JET: IAutoMovieFluidSpray = {
  id: "jet",
  column: 1,
  row: 1,
  rate: 8,
  lifetime: 1,
  speed: 4,
  direction: { x: 0, y: 1, z: 0 },
  spread: 0,
  size: 0.1,
  seed: 42,
  maxParticles: 16,
  lodDistance: 10,
};

/** A 4 x 4 pool of 0.5 m depth at origin (2, 1, -3) with half-metre cells, g = 8, dt = 1/64. */
function misted(sprays: IAutoMovieFluidSpray[]): IAutoMovieFluidDomain {
  return fluidDomain({
    id: "jet-basin",
    grid: { columns: 4, rows: 4, cellX: 0.5, cellZ: 0.5, origin: { x: 2, y: 1, z: -3 } },
    solver: { fixedStepDuration: 0.015625, gravity: 8, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 5_000 },
    bed: new Array<number>(16).fill(0),
    depth: new Array<number>(16).fill(0.5),
    solid: new Array<boolean>(16).fill(false),
    sprays,
  });
}

/** The live particle indices of a sample. */
function indices(particles: readonly IAutoMovieFluidSprayParticle[]): number[] {
  return particles.map((particle: IAutoMovieFluidSprayParticle): number => particle.index);
}

/** Whether two particle lists hold the same positions within a tolerance. */
function samePositions(
  a: readonly IAutoMovieFluidSprayParticle[],
  b: readonly IAutoMovieFluidSprayParticle[],
  tolerance: number,
): boolean {
  return a.length === b.length && a.every((particle, at): boolean => vclose(particle.position, b[at]!.position, tolerance));
}

describe("AutoMovieEngineFluid.sampleFluidSpray", () => {
  const DOMAIN = misted([JET]);
  // Step 64 is t = 1 s: index 0 is one lifetime old and dead, index 8 launches now.
  const STATE: IAutoMovieFluidState = AutoMovieEngineFluid.simulateFluidDomain(DOMAIN, 64);

  it("places the live set on the declared ballistic arc without touching the water", () => {
    const sample = AutoMovieEngineFluid.sampleFluidSpray({ domain: DOMAIN, state: STATE });
    assert.equal(STATE.time, 1);
    assert.deepEqual(indices(sample.particles), [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.equal(sample.step, 64);
    // Index 6 is 0.25 s old: nozzle (2.75, 1.5, -2.25) + (0, 4 a - 4 a^2, 0).
    const particle = sample.particles[5]!;
    assert.equal(particle.spray, "jet");
    assert.ok(vclose(particle.position, { x: 2.75, y: 2.25, z: -2.25 }, 1e-12));
    assert.ok(nclose(particle.ageRatio, 0.25, 1e-12));
    assert.ok(nclose(particle.size, 0.1, 1e-12));
    assert.ok(STATE.depth.every((value: number): boolean => value === 0.5));
  });

  it("keeps the newest survivors under a cap and thins by camera distance deterministically", () => {
    const capped = AutoMovieEngineFluid.sampleFluidSpray({ domain: misted([{ ...JET, maxParticles: 3 }]), state: STATE });
    assert.deepEqual(indices(capped.particles), [6, 7, 8]);
    const thinned = AutoMovieEngineFluid.sampleFluidSpray({ domain: DOMAIN, state: STATE, cameraDistance: 25 });
    const again = AutoMovieEngineFluid.sampleFluidSpray({ domain: DOMAIN, state: STATE, cameraDistance: 25 });
    assert.deepEqual(indices(thinned.particles), [3, 6]);
    assert.ok(samePositions(again.particles, thinned.particles, 0));
    assert.equal(
      AutoMovieEngineFluid.sampleFluidSpray({ domain: DOMAIN, state: STATE, cameraDistance: -40 }).particles.length,
      8,
    );
    // Stride 8 over the live indices 1..8 still keeps index 8.
    assert.deepEqual(
      indices(AutoMovieEngineFluid.sampleFluidSpray({ domain: DOMAIN, state: STATE, cameraDistance: 70 }).particles),
      [8],
    );
  });

  it("launches a spread jet on the speed sphere once gravity is removed", () => {
    const spread = AutoMovieEngineFluid.sampleFluidSpray({ domain: misted([{ ...JET, spread: 0.75 }]), state: STATE });
    assert.equal(spread.particles.length, 8);
    for (const particle of spread.particles) {
      const age: number = particle.ageRatio;
      const dx: number = particle.position.x - 2.75;
      const dy: number = particle.position.y - 1.5 + 0.5 * 8 * age * age;
      const dz: number = particle.position.z + 2.25;
      assert.ok(nclose(Math.hypot(dx, dy, dz), 4 * age, 1e-9));
    }
    assert.ok(spread.particles.some((particle): boolean => particle.position.x !== 2.75));
  });

  it("samples no emitter, the first lifetime and several emitters at their bounds", () => {
    const bare = misted([]);
    assert.equal(
      AutoMovieEngineFluid.sampleFluidSpray({ domain: bare, state: AutoMovieEngineFluid.simulateFluidDomain(bare, 64) })
        .particles.length,
      0,
    );
    const early = AutoMovieEngineFluid.simulateFluidDomain(DOMAIN, 16);
    assert.deepEqual(indices(AutoMovieEngineFluid.sampleFluidSpray({ domain: DOMAIN, state: early }).particles), [0, 1, 2]);
    const two = misted([JET, { ...JET, id: "mist", column: 2, row: 2 }]);
    assert.equal(
      AutoMovieEngineFluid.sampleFluidSpray({ domain: two, state: STATE }).particles.filter((p) => p.spray === "mist")
        .length,
      8,
    );
  });

  it("names a foreign state rather than answering with an empty jet", () => {
    assert.throws(
      () =>
        AutoMovieEngineFluid.sampleFluidSpray({
          domain: DOMAIN,
          state: AutoMovieEngineFluid.simulateFluidDomain(fluidDomain({ id: "other-basin" }), 0),
        }),
      (error: unknown): boolean =>
        error instanceof Error && error.message.includes("jet-basin") && error.message.includes("other-basin"),
    );
  });

  it("launches along an axis whose squared length overflows or underflows", () => {
    const unit = AutoMovieEngineFluid.sampleFluidSpray({ domain: DOMAIN, state: STATE }).particles;
    for (const factor of [1e200, 1e-200]) {
      const scaled = AutoMovieEngineFluid.sampleFluidSpray({
        domain: misted([{ ...JET, direction: { x: 0, y: factor, z: 0 } }]),
        state: STATE,
      }).particles;
      assert.ok(samePositions(scaled, unit, 1e-6), `axis scale ${factor}`);
    }
  });
});

describe("AutoMovieEngineFluid.prepareFluidSpray", () => {
  const DOMAIN = misted([
    { ...JET, maxParticles: 3 },
    {
      ...JET,
      id: "mist",
      column: 2,
      row: 3,
      rate: 13,
      lifetime: 0.5,
      direction: { x: 2, y: -1, z: 4 },
      spread: 0.75,
      seed: 43,
      maxParticles: 2,
    },
  ]);
  const FIRST = AutoMovieEngineFluid.simulateFluidDomain(DOMAIN, 0);

  it("launches zero-age particles at the authored centres in declaration order into fresh records", () => {
    const read = AutoMovieEngineFluid.prepareFluidSpray(DOMAIN);
    const launch = read(FIRST);
    const replay = read(FIRST);
    assert.deepEqual(
      launch.particles.map((particle) => [particle.spray, particle.index, particle.ageRatio]),
      [
        ["jet", 0, 0],
        ["mist", 0, 0],
      ],
    );
    assert.ok(vclose(launch.particles[0]!.position, { x: 2.75, y: 1.5, z: -2.25 }, 0));
    assert.ok(vclose(launch.particles[1]!.position, { x: 3.25, y: 1.5, z: -1.25 }, 0));
    assert.notEqual(replay.particles, launch.particles);
    assert.notEqual(replay.particles[0], launch.particles[0]);
    assert.notEqual(replay.particles[0]!.position, launch.particles[0]!.position);
  });

  it("matches one-off samples across out-of-order seeks and camera distances", () => {
    const read = AutoMovieEngineFluid.prepareFluidSpray(DOMAIN);
    const middle = AutoMovieEngineFluid.simulateFluidDomain(DOMAIN, 16);
    const late = AutoMovieEngineFluid.simulateFluidDomain(DOMAIN, 64);
    for (const [state, cameraDistance] of [
      [late, undefined],
      [middle, -3],
      [late, 10],
      [FIRST, 25],
      [late, undefined],
    ] as const)
      assert.deepEqual(
        read(state, cameraDistance),
        AutoMovieEngineFluid.sampleFluidSpray({ domain: DOMAIN, state, cameraDistance }),
        `step ${state.step} at ${cameraDistance ?? 0} m`,
      );
  });

  it("samples an empty emitter list and names a foreign state domain", () => {
    assert.equal(AutoMovieEngineFluid.prepareFluidSpray(misted([]))(FIRST).particles.length, 0);
    assert.throws(
      () => AutoMovieEngineFluid.prepareFluidSpray(DOMAIN)({ ...FIRST, domain: "other-basin" }),
      (error: unknown): boolean =>
        error instanceof Error && error.message.includes("jet-basin") && error.message.includes("other-basin"),
    );
  });
});
