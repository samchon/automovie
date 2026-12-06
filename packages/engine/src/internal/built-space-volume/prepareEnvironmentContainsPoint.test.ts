import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieConvexSpaceCell,
} from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import {
  prepareEnvironmentContainsPoint,
} from "./prepareEnvironmentContainsPoint";

/** The box x in [x0, x1], y in [0, 1], z in [0, 1] as one half-space cell. */
function box(x0: number, x1: number): IAutoMovieConvexSpaceCell {
  return {
    id: `box${x0}`,
    planes: [
      { normal: { x: 1, y: 0, z: 0 }, offset: x1 },
      { normal: { x: -1, y: 0, z: 0 }, offset: -x0 },
      { normal: { x: 0, y: 1, z: 0 }, offset: 1 },
      { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
      { normal: { x: 0, y: 0, z: 1 }, offset: 1 },
      { normal: { x: 0, y: 0, z: -1 }, offset: 0 },
    ],
  };
}

function space(id: string, parent: string | null, x0: number): IAutoMovieBuiltSpace {
  return { id, kind: "room", parent, cells: [box(x0, x0 + 1)] };
}

/** House [0, 1] holds hall [1, 2], which holds closet [2, 3]; yard [5, 6] stands apart. */
const environment: IAutoMovieBuiltEnvironment = {
  version: 1,
  id: "house",
  units: "meter",
  buildings: [],
  models: [],
  modelReferences: [],
  elements: [],
  spaces: [
    space("house", null, 0),
    space("hall", "house", 1),
    space("closet", "hall", 2),
    space("yard", null, 5),
  ],
  boundaries: [],
  openings: [],
  connectors: [],
  surfaces: [],
  walkable: [],
};

test("contains a point in the space or any descendant", () => {
  const contains = prepareEnvironmentContainsPoint(environment, "house");
  assert.equal(contains({ x: 0.5, y: 0.5, z: 0.5 }), true);
  assert.equal(contains({ x: 1.5, y: 0.5, z: 0.5 }), true);
  assert.equal(contains({ x: 2.5, y: 0.5, z: 0.5 }), true);
  assert.equal(contains({ x: 5.5, y: 0.5, z: 0.5 }), false);
  assert.equal(contains({ x: 0.5, y: 1.5, z: 0.5 }), false);
});

test("excludes the ancestors of an inner space", () => {
  const contains = prepareEnvironmentContainsPoint(environment, "hall");
  assert.equal(contains({ x: 0.5, y: 0.5, z: 0.5 }), false);
  assert.equal(contains({ x: 1.5, y: 0.5, z: 0.5 }), true);
  assert.equal(contains({ x: 2.5, y: 0.5, z: 0.5 }), true);
});

test("admits a face within the containment slack and refuses beyond it", () => {
  const contains = prepareEnvironmentContainsPoint(environment, "closet");
  assert.equal(contains({ x: 3 + 5e-10, y: 0.5, z: 0.5 }), true);
  assert.equal(contains({ x: 3 + 1e-6, y: 0.5, z: 0.5 }), false);
});

test("throws before preparing for an undeclared space", () => {
  assert.throws(() => prepareEnvironmentContainsPoint(environment, "attic"), {
    message: 'built environment "house" has no logical space "attic"',
  });
});
