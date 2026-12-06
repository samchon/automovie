import type {
  IAutoMovieResolvedBone,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodyBoundaryValidation } from "./prepareSoftBodyBoundaryValidation";

/**
 * A 3 x 1 strip: particle 0 a moving anchor on the left hand, particle 2 a
 * static anchor, particle 1 skinned to the chest, and one body capsule.
 */
function strip(): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "strip",
    units: "meter",
    lattice: { columns: 3, rows: 1 },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 4,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 100,
    },
    rest: [0, 0, 0, 1, 0, 0, 2, 0, 0],
    mass: [1, 1, 1],
    anchors: [
      {
        id: "hand",
        particle: 0,
        position: null,
        binding: {
          kind: "actor-bone",
          actor: "hero",
          bone: "leftHand",
          offset: { x: 0, y: 0, z: 0 },
        },
      },
      { id: "pin", particle: 2, position: null },
    ],
    states: [],
    colliders: [
      {
        kind: "body-capsule",
        id: "forearm",
        actor: "hero",
        capsule: { from: "leftLowerArm", to: "leftHand", radius: 0.04 },
      },
    ],
    wind: null,
    selfCollision: false,
    skin: {
      actor: "hero",
      particles: [
        {
          particle: 1,
          weights: [{ bone: "chest", weight: 1 }],
          maxDistance: 0.1,
        },
      ],
    },
  };
}

const chest: IAutoMovieResolvedBone = {
  bone: "chest",
  localRotation: { x: 0, y: 0, z: 0, w: 1 },
  worldPosition: { x: 0, y: 1, z: 0 },
  worldRotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A complete sample of step `step`, with the given fields replaced. */
function sample(
  step: number,
  partial: Partial<IAutoMovieSoftBodyBoundarySample> = {},
): IAutoMovieSoftBodyBoundarySample {
  return {
    step,
    anchors: [{ particle: 0, position: { x: 0, y: 0, z: 0 } }],
    capsules: [
      {
        id: "forearm",
        from: { x: 0, y: 1, z: 0 },
        to: { x: 0, y: 0.7, z: 0 },
        radius: 0.04,
      },
    ],
    bones: [chest],
    ...partial,
  };
}

const authored: ReadonlySet<number> = new Set([0, 2]);

/** Assert a sample read as boundary[3] is refused for `reason`. */
function refuses(
  validate: (boundary: IAutoMovieSoftBodyBoundarySample, index: number) => void,
  boundary: IAutoMovieSoftBodyBoundarySample,
  reason: string,
): void {
  assert.throws(() => validate(boundary, 3), {
    message: `soft body "strip" moving boundary[3] ${reason}`,
  });
}

test("admits a complete sample at its own absolute step", () => {
  const validate = prepareSoftBodyBoundaryValidation(strip(), authored);
  validate(sample(0), 0);
  validate(sample(7), 7);
  // A released moving anchor counts as named.
  validate(sample(1, { anchors: [], released: [0] }), 1);
});

test("refuses a sample naming another step", () => {
  assert.throws(
    () => prepareSoftBodyBoundaryValidation(strip(), authored)(sample(1), 0),
    { message: 'soft body "strip" moving boundary[0] must name absolute step 0' },
  );
});

test("refuses an anchor particle outside the lattice or not an integer", () => {
  const validate = prepareSoftBodyBoundaryValidation(strip(), authored);
  for (const particle of [-1, 3, 0.5])
    refuses(
      validate,
      sample(3, {
        anchors: [
          { particle: 0, position: { x: 0, y: 0, z: 0 } },
          { particle, position: { x: 0, y: 0, z: 0 } },
        ],
      }),
      "has an invalid anchor particle",
    );
});

test("holds an unauthored particle only when the authored set is given", () => {
  const extra: IAutoMovieSoftBodyBoundarySample = sample(3, {
    anchors: [
      { particle: 0, position: { x: 0, y: 0, z: 0 } },
      { particle: 1, position: { x: 1, y: 0, z: 0 } },
    ],
  });
  prepareSoftBodyBoundaryValidation(strip(), authored)(extra, 3);
  refuses(
    prepareSoftBodyBoundaryValidation(strip(), undefined),
    extra,
    "particle 1 is not an authored moving anchor",
  );
});

test("refuses holding a static authored anchor", () => {
  refuses(
    prepareSoftBodyBoundaryValidation(strip(), authored),
    sample(3, {
      anchors: [
        { particle: 0, position: { x: 0, y: 0, z: 0 } },
        { particle: 2, position: { x: 2, y: 0, z: 0 } },
      ],
    }),
    "particle 2 is not an authored moving anchor",
  );
});

test("refuses a repeated, wrongly released or missing moving anchor", () => {
  const validate = prepareSoftBodyBoundaryValidation(strip(), authored);
  const held = { particle: 0, position: { x: 0, y: 0, z: 0 } };
  refuses(
    validate,
    sample(3, { anchors: [held, held] }),
    "repeats anchor particle 0",
  );
  refuses(
    validate,
    sample(3, { released: [1] }),
    "releases particle 1, which is not an authored moving anchor",
  );
  refuses(
    validate,
    sample(3, { released: [0] }),
    "both holds and releases particle 0",
  );
  refuses(
    validate,
    sample(3, { anchors: [] }),
    "is missing authored moving anchor particle 0",
  );
});

test("refuses a repeated, unknown, flat or missing body capsule", () => {
  const validate = prepareSoftBodyBoundaryValidation(strip(), authored);
  const forearm = sample(0).capsules[0]!;
  refuses(
    validate,
    sample(3, { capsules: [forearm, forearm] }),
    'repeats capsule "forearm"',
  );
  refuses(
    validate,
    sample(3, { capsules: [forearm, { ...forearm, id: "shin" }] }),
    'capsule "shin" is not an authored body capsule',
  );
  refuses(
    validate,
    sample(3, { capsules: [{ ...forearm, radius: 0 }] }),
    "capsule radius must be positive",
  );
  refuses(
    validate,
    sample(3, { capsules: [] }),
    'is missing authored body capsule "forearm"',
  );
});

test("requires every registered external capsule beside the authored ones", () => {
  const validate = prepareSoftBodyBoundaryValidation(strip(), authored, ["shin"]);
  const forearm = sample(0).capsules[0]!;
  validate(sample(3, { capsules: [forearm, { ...forearm, id: "shin" }] }), 3);
  refuses(
    validate,
    sample(3, { capsules: [forearm, { ...forearm, id: "thigh" }] }),
    'capsule "thigh" is not a registered capsule',
  );
  refuses(
    validate,
    sample(3),
    'is missing registered capsule "shin"',
  );
});

test("requires each skin bone exactly once", () => {
  const validate = prepareSoftBodyBoundaryValidation(strip(), authored);
  refuses(validate, sample(3, { bones: [] }), 'is missing skin bone "chest"');
  refuses(
    validate,
    sample(3, { bones: undefined }),
    'is missing skin bone "chest"',
  );
  refuses(
    validate,
    sample(3, { bones: [chest, chest] }),
    'repeats skin bone "chest"',
  );
});

test("reads no bones for a domain without a skin", () => {
  prepareSoftBodyBoundaryValidation({ ...strip(), skin: null }, authored)(
    sample(3, { bones: [chest, chest] }),
    3,
  );
});
