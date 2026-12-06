import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineGeometry, AutoMovieEngineSoftBody } from "../index";

/** A 6 x 4 stitched panel in physical index space with two openings. */
function sewnPanel(): IAutoMovieIndexedSoftCloth {
  const rest: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < 4; ++row)
    for (let column: number = 0; column < 6; ++column) {
      const a: number = row * 6 + column;
      rest.push(column, 0.25, row);
      if (row === 3 || column === 5 || (row === 1 && (column === 1 || column === 3))) continue;
      indices.push(a, a + 6, a + 1, a + 1, a + 6, a + 7);
    }
  return {
    type: "indexed-cloth",
    version: 1,
    units: "meter",
    id: "sewn-panel",
    rest,
    indices,
    mass: new Array<number>(24).fill(1),
    solver: {
      fixedStepDuration: 0.25,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 4,
      stretchCompliance: 0.001,
      dihedralCompliance: 0.001,
      referenceSpeed: 1,
      maxSteps: 4,
    },
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: true,
    contact: { thickness: 0.01, friction: 0 },
  };
}

describe("AutoMovieEngineSoftBody indexed cloth", (): void => {
  test("admits a three-rim panel with its declared topology and an exactly static rest", (): void => {
    const domain = sewnPanel();
    assert.ok(AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success);
    const budget = AutoMovieEngineSoftBody.softBodyBudget(domain);
    // 15 quads minus 2 openings = 13 quads: 26 faces, 51 edges, 27 hinges.
    assert.deepEqual(
      [budget.particles, budget.triangles, budget.structural, budget.dihedral],
      [24, 26, 51, 27],
    );
    const rest = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(1);
    assert.ok(rest.positions.every((value: number, i: number): boolean => nclose(value, domain.rest[i]!, 1e-12)));
    assert.ok(rest.velocities.every((value: number): boolean => nclose(value, 0, 1e-12)));
  });

  test("holds a gripped index with its load, replays after rewind and keeps the material rims", (): void => {
    const domain = sewnPanel();
    const surface = AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(domain);
    const rest = AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain)(1);
    const rims = AutoMovieEngineGeometry.measureMeshPieces(surface(rest).mesh, true)[0]?.boundaryCycles;
    assert.equal(rims?.length, 3, "outer rim and two inner rims");

    const boundary: IAutoMovieSoftBodyBoundarySample = {
      step: 1,
      capsules: [],
      anchors: [{ particle: 0, position: { x: 0, y: 0.5, z: 0 } }],
    };
    const run = AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(domain)({
      step: 0,
      anchors: [],
      capsules: [],
    });
    let load: IAutoMovieVector3 | undefined;
    run.advance(
      boundary,
      {
        step: (_step, _positions, _velocities, loads): void => {
          load = loads[0];
        },
      },
      true,
    );
    const held = run.read();
    assert.ok(load !== undefined && Math.hypot(load.x, load.y, load.z) > 0);
    assert.equal(held.positions[1], 0.5);
    assert.equal(held.velocities[1], 0);
    run.rewind();
    run.advance(boundary);
    assert.deepEqual(run.read(), held);

    const moved = surface(held);
    assert.deepEqual(moved.mesh.indices, domain.indices);
    assert.equal(moved.mesh.positions[3 * rims![0]![0]! + 1], 0.5);
  });

  test("projects every indexed particle of a falling panel onto a floor after one step", (): void => {
    const domain = sewnPanel();
    const fallen = AutoMovieEngineSoftBody.prepareSimulateSoftBody({
      ...domain,
      solver: { ...domain.solver, gravity: { x: 0, y: -8, z: 0 } },
      colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
    })(1);
    assert.equal(fallen.contacts, 24);
    assert.ok(fallen.positions.every((value: number, i: number): boolean => i % 3 !== 1 || nclose(value, 0, 1e-12)));
  });

  test("refuses a duplicate directed face", (): void => {
    const domain = sewnPanel();
    assert.ok(
      !AutoMovieEngineSoftBody.validateSoftBodyDomain({
        domain: { ...domain, indices: [...domain.indices, ...domain.indices.slice(0, 3)] },
      }).success,
    );
  });
});
