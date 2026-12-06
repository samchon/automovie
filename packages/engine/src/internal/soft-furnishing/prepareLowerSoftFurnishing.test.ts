import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftFurnishing,
  IAutoMovieSoftFurnishingFrame,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLowerSoftFurnishing } from "./prepareLowerSoftFurnishing";

/** Two free particles one metre apart, falling under gravity. */
function pair(partial: Partial<IAutoMovieSoftBodyDomain> = {}): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "pair",
    units: "meter",
    lattice: { columns: 2, rows: 1 },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 4,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 100,
    },
    rest: [0, 0, 0, 1, 0, 0],
    mass: [1, 1],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
    ...partial,
  };
}

function curtain(partial: Partial<IAutoMovieSoftFurnishing> = {}): IAutoMovieSoftFurnishing {
  return {
    id: "drape",
    environment: "house",
    space: "room",
    domain: "pair",
    kind: "curtain",
    mode: "simulated",
    state: null,
    supports: [],
    material: null,
    ...partial,
  };
}

function notRun(reason: string): IAutoMovieSoftFurnishingFrame {
  return {
    furnishing: "drape",
    analysis: { domain: "pair", kind: "soft-body", status: "not-run", reason, unsupported: [] },
    state: null,
    surface: null,
  };
}

test("solves the step a shot second lands on", () => {
  const read = prepareLowerSoftFurnishing({ furnishing: curtain(), domain: pair() });
  const frame: IAutoMovieSoftFurnishingFrame = read(0.01);
  assert.deepEqual(frame.analysis, {
    domain: "pair",
    kind: "soft-body",
    status: "solved",
    reason: null,
    unsupported: [],
  });
  assert.equal(frame.state?.step, 1);
  // One explicit step of free fall: y = g dt^2.
  assert.equal(frame.state?.positions[1], -9.8 * 0.01 * 0.01);
  assert.notEqual(frame.surface, null);
  assert.equal(read(-1).state?.step, 0);
});

test("runs no step past the declared budget", () => {
  // 1.01 / 0.01 lands on step 101 of 100.
  const frame = prepareLowerSoftFurnishing({ furnishing: curtain(), domain: pair() })(1.01);
  assert.deepEqual(frame, {
    furnishing: "drape",
    analysis: {
      domain: "pair",
      kind: "soft-body",
      status: "not-run",
      reason:
        'shot second 1.01 lands on step 101 of soft body "pair", past the 100 steps its own budget declares',
      unsupported: [],
    },
    state: null,
    surface: null,
  });
});

test("holds a rest furnishing at step zero and clones it per read", () => {
  const read = prepareLowerSoftFurnishing({
    furnishing: curtain({ mode: "rest" }),
    domain: pair(),
  });
  const first: IAutoMovieSoftFurnishingFrame = read(5);
  assert.equal(first.analysis.status, "rest");
  assert.equal(first.state?.step, 0);
  assert.deepEqual(Array.from(first.state!.positions), [0, 0, 0, 1, 0, 0]);
  const second: IAutoMovieSoftFurnishingFrame = read(9);
  assert.deepEqual(second, first);
  assert.notEqual(second, first);
  assert.notEqual(second.state, first.state);
});

test("reports self-collision without contact as unsupported and holds the rest", () => {
  const frame = prepareLowerSoftFurnishing({
    furnishing: curtain(),
    domain: pair({ selfCollision: true }),
  })(1);
  assert.deepEqual(frame.analysis, {
    domain: "pair",
    kind: "soft-body",
    status: "unsupported",
    reason: 'soft body "pair" needs contact thickness and friction to compute self-contact',
    unsupported: ["self-collision"],
  });
  assert.equal(frame.state?.step, 0);
});

test("computes nothing for a mismatched pairing, an invalid domain or an undeclared state", () => {
  assert.deepEqual(
    prepareLowerSoftFurnishing({ furnishing: curtain({ domain: "rug" }), domain: pair() })(0),
    {
      ...notRun('soft furnishing "drape" draws soft body "rug", not the supplied "pair"'),
    },
  );
  assert.deepEqual(
    prepareLowerSoftFurnishing({ furnishing: curtain(), domain: pair({ mass: [1] }) })(0),
    notRun('soft body "pair" did not validate, so no state was computed'),
  );
  assert.deepEqual(
    prepareLowerSoftFurnishing({ furnishing: curtain({ state: "open" }), domain: pair() })(0),
    notRun('soft body "pair" does not declare a named state "open"'),
  );
});

test("rethrows a failed rest solve on every read", () => {
  const read = prepareLowerSoftFurnishing({
    furnishing: curtain({ mode: "rest" }),
    domain: pair({
      colliders: [
        {
          kind: "body-capsule",
          id: "forearm",
          actor: "hero",
          capsule: { from: "leftLowerArm", to: "leftHand", radius: 0.04 },
        },
      ],
    }),
  });
  for (const t of [0, 1])
    assert.throws(() => read(t), {
      message: 'soft body "pair" needs resolved moving boundaries for body capsules',
    });
});
