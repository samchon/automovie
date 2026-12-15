import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftFurnishing,
  IAutoMovieSoftFurnishingFrame,
} from "@automovie/interface";

import { prepareSimulateSoftBody } from "../soft-body-solver/prepareSimulateSoftBody";
import { softPanel } from "../test/engine/softPanel";
import { softFurnishing } from "../test/render/softFurnishing";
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

test("runs the fold contact in a furnished sheet's first step, which a sheet without self-contact crosses", () => {
  const dt: number = 1 / 64;
  const domain: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 2 });
  // A held triangle in z = 0 and a free vertex at (0.3, 0.3, 1).
  domain.rest = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0.3, 0.3, 1];
  domain.anchors = [0, 1, 2].map((particle: number) => ({ id: `anchor-${particle}`, particle, position: null }));
  domain.solver.fixedStepDuration = dt;
  // Gravity that moves the free vertex 2 m down in one step.
  domain.solver.gravity = { x: 0, y: 0, z: -2 / (dt * dt) };
  domain.solver.stiffness = { structural: 0, shear: 0, bend: 0 };
  domain.contact = { thickness: 0.05, friction: 0 };
  domain.selfCollision = true;
  const frame: IAutoMovieSoftFurnishingFrame = prepareLowerSoftFurnishing({ furnishing: softFurnishing(), domain })(dt);
  assert.equal(frame.analysis.status, "solved");
  assert.equal(frame.state?.step, 1);
  // Two half-thicknesses above the held face.
  assert.ok(nclose(frame.state!.positions[11]!, 0.1, 1e-9));
  assert.ok(nclose(prepareSimulateSoftBody({ ...domain, selfCollision: false })(1).positions[11]!, -1, 1e-9));
});

describe("a 3 x 3 window curtain on its hook", () => {
  /** A 3 x 3 curtain hung from a hook at 1/64 s steps over 1,000 steps, with an "open" state. */
  const hung = (overrides: Partial<IAutoMovieSoftBodyDomain> = {}): IAutoMovieSoftBodyDomain =>
    softPanel({
      columns: 3,
      rows: 3,
      overrides: {
        anchors: [{ id: "hook", particle: 0, position: null }],
        states: [{ id: "open", anchors: [{ anchor: "hook", position: { x: 0.5, y: 0, z: 0 } }] }],
        ...overrides,
      },
    });
  const frame = (furnishing: IAutoMovieSoftFurnishing, domain: IAutoMovieSoftBodyDomain): IAutoMovieSoftFurnishingFrame =>
    prepareLowerSoftFurnishing({ furnishing, domain })(0.5);

  test("names the soft body it was not given", () => {
    const mismatched: IAutoMovieSoftFurnishingFrame = frame(softFurnishing({ domain: "other" }), hung());
    assert.deepEqual([mismatched.analysis.status, mismatched.state, mismatched.surface], ["not-run", null, null]);
    assert.ok((mismatched.analysis.reason ?? "").includes('soft body "other"'));
  });

  test("surfaces the rest configuration for unsupported self-contact and for rest mode", () => {
    const unsupported: IAutoMovieSoftFurnishingFrame = frame(softFurnishing(), hung({ selfCollision: true }));
    assert.equal(unsupported.analysis.status, "unsupported");
    assert.ok(unsupported.analysis.unsupported.includes("self-collision"));
    assert.equal(unsupported.state?.step, 0);
    assert.notEqual(unsupported.surface, null);

    const resting: IAutoMovieSoftFurnishingFrame = frame(softFurnishing({ mode: "rest" }), hung());
    assert.deepEqual([resting.analysis.status, resting.state?.step, resting.analysis.reason], ["rest", 0, null]);
  });

  test("solves a named-state furnishing to the step of its second with its surface", () => {
    const solved: IAutoMovieSoftFurnishingFrame = frame(softFurnishing({ state: "open" }), hung());
    assert.deepEqual([solved.analysis.kind, solved.analysis.status, solved.analysis.unsupported, solved.furnishing], ["soft-body", "solved", [], "window-curtain"]);
    // 0.5 s at 1/64 s.
    assert.deepEqual([solved.state?.step, solved.state?.state, solved.surface?.step], [32, "open", 32]);
  });

  test("solves the budget's last step and reports the first second past it without throwing", () => {
    // 1000 steps of 1/64 s reach 15.625 s and no further; 16 s is step 1024.
    const lowerAt = prepareLowerSoftFurnishing({ furnishing: softFurnishing(), domain: hung() });
    const late: IAutoMovieSoftFurnishingFrame = lowerAt(16);
    assert.deepEqual([late.analysis.status, late.state, late.surface], ["not-run", null, null]);
    assert.ok((late.analysis.reason ?? "").includes("step 1024"));
    assert.equal(lowerAt(15.625).state?.step, 1_000);
    assert.equal(lowerAt(-4).state?.step, 0);
  });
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
