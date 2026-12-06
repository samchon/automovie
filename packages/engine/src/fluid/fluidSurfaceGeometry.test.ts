import type { IAutoMovieFluidDomain, IAutoMovieVector3 } from "@automovie/interface";

import { fluidDomain } from "../../../../tooling/test-runner/src/support/motions/fluidDomain";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFluid } from "./AutoMovieEngineFluid";

/** A pool of half-metre cells at origin (2, 1, -3). */
function pool(columns: number, rows: number, bed: number[], depth: number[], solid?: boolean[]): IAutoMovieFluidDomain {
  return fluidDomain({
    id: "reflecting-pool",
    grid: { columns, rows, cellX: 0.5, cellZ: 0.5, origin: { x: 2, y: 1, z: -3 } },
    solver: { fixedStepDuration: 0.015625, gravity: 8, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 5_000 },
    bed,
    depth,
    solid: solid ?? new Array<boolean>(columns * rows).fill(false),
  });
}

/** The surface of a domain at an absolute step. */
function surfaceAt(domain: IAutoMovieFluidDomain, step: number) {
  return AutoMovieEngineFluid.fluidSurfaceGeometry({ domain, state: AutoMovieEngineFluid.simulateFluidDomain(domain, step) });
}

/** The xyz triple of a dense attribute at a vertex. */
function triple(values: readonly number[], vertex: number): IAutoMovieVector3 {
  return { x: values[vertex * 3]!, y: values[vertex * 3 + 1]!, z: values[vertex * 3 + 2]! };
}

describe("AutoMovieEngineFluid.fluidSurfaceGeometry", () => {
  it("restates a still flat pool's grid, depth, uvs and bounds", () => {
    const still = surfaceAt(pool(4, 4, new Array(16).fill(0), new Array(16).fill(0.5)), 0);
    const { positions, normals, uvs, indices } = still.mesh;
    assert.deepEqual(
      [positions.length, normals?.length, uvs?.length, still.flow.length, indices?.length],
      [48, 48, 32, 32, 6 * 3 * 3],
    );
    for (let cell: number = 0; cell < 16; ++cell) {
      const row: number = Math.floor(cell / 4);
      const column: number = cell % 4;
      // Cell centres at origin + (0.25 + 0.5 c, bed + depth, 0.25 + 0.5 r).
      assert.ok(vclose(triple(positions, cell), { x: 2.25 + column * 0.5, y: 1.5, z: -2.75 + row * 0.5 }, 1e-12));
      assert.ok(vclose(triple(normals!, cell), { x: 0, y: 1, z: 0 }, 1e-12));
      assert.deepEqual([uvs![cell * 2], uvs![cell * 2 + 1]], [column / 3, row / 3]);
      assert.deepEqual([still.flow[cell * 2], still.flow[cell * 2 + 1]], [0, 0]);
    }
    assert.ok(still.bounds !== null);
    assert.ok(vclose(still.bounds.min, { x: 2.25, y: 1.5, z: -2.75 }, 1e-12));
    assert.ok(vclose(still.bounds.max, { x: 3.75, y: 1.5, z: -1.25 }, 1e-12));
    assert.deepEqual([still.step, still.domain], [0, "reflecting-pool"]);
  });

  it("carries the hand-computed normal of a surface rising 0.5 per metre along x", () => {
    const bed: number[] = Array.from({ length: 9 }, (_, k: number): number => (k % 3) * 0.25);
    const slope = surfaceAt(pool(3, 3, bed, new Array(9).fill(0.5)), 0);
    const expected: IAutoMovieVector3 = { x: -0.5 / Math.sqrt(1.25), y: 1 / Math.sqrt(1.25), z: 0 };
    for (const vertex of [3, 4]) assert.ok(vclose(triple(slope.mesh.normals!, vertex), expected, 1e-12));
  });

  it("draws nothing for a drained basin or a single cell", () => {
    const nothing = surfaceAt(pool(4, 4, new Array(16).fill(0), new Array(16).fill(0)), 0);
    assert.deepEqual([nothing.mesh.indices ?? [], nothing.bounds, nothing.mesh.positions.length], [[], null, 48]);
    const alone = surfaceAt(pool(1, 1, [0], [0.5]), 0);
    assert.deepEqual([alone.mesh.indices ?? [], alone.mesh.positions.length], [[], 3]);
    assert.ok(vclose(triple(alone.mesh.normals!, 0), { x: 0, y: 1, z: 0 }, 1e-12));
    assert.deepEqual(alone.mesh.uvs, [0, 0]);
  });

  it("removes exactly the four quads touching an interior pier", () => {
    const solid: boolean[] = new Array<boolean>(16).fill(false);
    solid[5] = true;
    const depth: number[] = new Array<number>(16).fill(0.5);
    depth[5] = 0;
    const around = surfaceAt(pool(4, 4, new Array(16).fill(0), depth, solid), 0);
    assert.equal(around.mesh.indices!.length, 6 * 5);
    assert.ok(around.mesh.indices!.every((index: number): boolean => index !== 5));
  });

  it("averages the four faces around each cell into its vertex flow", () => {
    const moving = pool(4, 4, new Array(16).fill(0), [
      0.5, 0.5, 0.25, 0.25, 0.5, 0.5, 0.25, 0.25, 0.5, 0.5, 0.25, 0.25, 0.5, 0.5, 0.25, 0.25,
    ]);
    const state = AutoMovieEngineFluid.simulateFluidDomain(moving, 20);
    const flowing = AutoMovieEngineFluid.fluidSurfaceGeometry({ domain: moving, state });
    for (let cell: number = 0; cell < 16; ++cell) {
      const west: number = Math.floor(cell / 4) * 5 + (cell % 4);
      assert.ok(nclose(flowing.flow[cell * 2]!, (state.velocityX[west]! + state.velocityX[west + 1]!) / 2, 0));
      assert.ok(nclose(flowing.flow[cell * 2 + 1]!, (state.velocityZ[cell]! + state.velocityZ[cell + 4]!) / 2, 0));
    }
    assert.ok(flowing.flow.some((value: number): boolean => value !== 0));
    assert.equal(flowing.step, 20);

    // Direct and prepared readers accept their own states and name a foreign one.
    const foreign = AutoMovieEngineFluid.simulateFluidDomain(fluidDomain({ id: "other-pool" }), 0);
    const read = AutoMovieEngineFluid.prepareFluidSurfaceGeometry(moving);
    const names = (error: unknown): boolean =>
      error instanceof Error && error.message.includes("reflecting-pool") && error.message.includes("other-pool");
    assert.throws(() => AutoMovieEngineFluid.fluidSurfaceGeometry({ domain: moving, state: foreign }), names);
    assert.throws(() => read(foreign), names);
    assert.equal(read(state).step, 20);
  });
});
