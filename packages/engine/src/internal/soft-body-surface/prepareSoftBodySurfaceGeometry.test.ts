import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodySurfaceGeometry } from "./prepareSoftBodySurfaceGeometry";

function lattice(columns: number, rows: number): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "rug",
    units: "meter",
    lattice: { columns, rows },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 1,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 1,
    },
    rest: [],
    mass: [],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

function state(step: number, positions: number[]): IAutoMovieSoftBodyState {
  return {
    domain: "rug",
    state: null,
    step,
    time: 0,
    positions,
    velocities: [],
    maxSpeed: 0,
    maxStrain: 0,
    contacts: 0,
  };
}

test("meshes a flat 2 x 2 sheet with upward normals and its bounds", () => {
  const surface = prepareSoftBodySurfaceGeometry(lattice(2, 2))(
    state(4, [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1]),
  );
  assert.deepEqual(surface, {
    domain: "rug",
    step: 4,
    mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      uvs: [0, 0, 1, 0, 0, 1, 1, 1],
      indices: [0, 2, 1, 1, 2, 3],
      skin: null,
    },
    bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 1 } },
  });
});

test("gives a cord upward normals and no bounds", () => {
  const surface = prepareSoftBodySurfaceGeometry(lattice(3, 1))(
    state(0, [0, 0, 0, 1, 2, 3, 4, 5, 6]),
  );
  assert.deepEqual(surface.mesh.normals, [0, 1, 0, 0, 1, 0, 0, 1, 0]);
  assert.deepEqual(surface.mesh.uvs, [0, 0, 0.5, 0, 1, 0]);
  assert.deepEqual(surface.mesh.indices, []);
  assert.equal(surface.bounds, null);
});

test("hands out fresh arrays at every read", () => {
  const read = prepareSoftBodySurfaceGeometry(lattice(2, 2));
  const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1];
  const first = read(state(0, positions));
  // A lattice surface is always indexed and carries its UVs.
  assert.ok(first.mesh.indices !== null);
  assert.ok(first.mesh.uvs !== null);
  first.mesh.indices.push(9);
  first.mesh.uvs.push(9);
  first.mesh.positions[0] = 9;
  const second = read(state(1, positions));
  assert.deepEqual(second.mesh.indices, [0, 2, 1, 1, 2, 3]);
  assert.ok(second.mesh.uvs !== null);
  assert.equal(second.mesh.uvs.length, 8);
  assert.equal(positions[0], 0);
});
