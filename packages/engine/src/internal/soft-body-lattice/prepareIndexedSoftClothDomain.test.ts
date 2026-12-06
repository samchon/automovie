import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyBoundarySample,
} from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { prepareIndexedSoftClothDomain } from "./prepareIndexedSoftClothDomain";

/** One right triangle with unit legs, held still with no gravity. */
function triangle(indices: number[] = [0, 1, 2]): IAutoMovieIndexedSoftCloth {
  return {
    type: "indexed-cloth",
    version: 1,
    id: "triangle",
    units: "meter",
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 4,
      referenceSpeed: 1,
      maxSteps: 100,
      stretchCompliance: 0,
    },
    rest: [0, 0, 0, 1, 0, 0, 0, 0, 1],
    mass: [1, 1, 1],
    indices,
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

const initial: IAutoMovieSoftBodyBoundarySample = {
  step: 0,
  anchors: [],
  capsules: [],
};

test("returns the admission failure of a malformed cloth", () => {
  assert.deepEqual(prepareIndexedSoftClothDomain(triangle([0, 1, 7])), {
    success: false,
    violations: [
      {
        kind: "range",
        path: "$input.indices",
        expected: 'soft body "triangle" has an invalid triangle at index 0',
        value: [0, 1, 7],
        severity: "error",
      },
    ],
  });
});

test("binds an admitted cloth's integration from its rest pose", () => {
  const admitted = prepareIndexedSoftClothDomain(triangle());
  assert.equal(admitted.success, true);
  if (!admitted.success) return;
  const run = admitted.prepareStepWithBoundaries()(initial);
  run.advance({ ...initial, step: 1 });
  // Without gravity or wind the rest pose is an equilibrium.
  assert.equal(run.step, 1);
  assert.deepEqual(
    Array.from(run.read().positions),
    [0, 0, 0, 1, 0, 0, 0, 0, 1],
  );
});

test("passes registered external capsules to the integration", () => {
  const admitted = prepareIndexedSoftClothDomain(triangle());
  if (!admitted.success) throw new Error("expected an admitted cloth");
  assert.throws(() => admitted.prepareStepWithBoundaries(null, ["shin"])(initial), {
    message:
      'soft body "triangle" moving boundary[0] is missing registered capsule "shin"',
  });
});
