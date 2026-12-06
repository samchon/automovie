import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyDomain,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyParticleCount } from "./softBodyParticleCount";

const solver = {
  fixedStepDuration: 0.01,
  gravity: { x: 0, y: -9.8, z: 0 },
  drag: 0,
  iterations: 1,
  referenceSpeed: 1,
  maxSteps: 1,
};

test("counts a lattice's columns times rows", () => {
  const domain: IAutoMovieSoftBodyDomain = {
    version: 1,
    id: "sheet",
    units: "meter",
    lattice: { columns: 3, rows: 2 },
    solver: { ...solver, stiffness: { structural: 1, shear: 1, bend: 1 } },
    rest: [],
    mass: [],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
  assert.equal(softBodyParticleCount(domain), 6);
});

test("counts an indexed cloth's masses", () => {
  const domain: IAutoMovieIndexedSoftCloth = {
    version: 1,
    type: "indexed-cloth",
    id: "scarf",
    units: "meter",
    solver: { ...solver, stretchCompliance: 0 },
    rest: [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1],
    mass: [1, 1, 1, 1],
    indices: [0, 2, 1, 1, 2, 3],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
  assert.equal(softBodyParticleCount(domain), 4);
});
