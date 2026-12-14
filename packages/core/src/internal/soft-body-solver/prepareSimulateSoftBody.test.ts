import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
  IAutoMovieSoftCollider,
} from "@automovie/interface";

import { softBodyParticleDistance } from "../soft-body-lattice/softBodyParticleDistance";
import { validateSoftBodyDomain } from "../soft-body-validation/validateSoftBodyDomain";
import { hasViolation } from "../test/archetypes/hasViolation";
import { softPanel } from "../test/engine/softPanel";
import { prepareSimulateSoftBody } from "./prepareSimulateSoftBody";

/** Two free particles one metre apart, falling under gravity. */
function pair(): IAutoMovieSoftBodyDomain {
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
  };
}

test("reads the rest pose at step zero", () => {
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody(pair())(0);
  assert.equal(state.step, 0);
  assert.deepEqual(Array.from(state.positions), [0, 0, 0, 1, 0, 0]);
});

test("free-falls the pair one explicit step without moving boundaries", () => {
  // Semi-implicit Euler: v = g dt, y = v dt; the unit edge keeps its length.
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody(pair())(1);
  const fall: number = -9.8 * 0.01 * 0.01;
  assert.equal(state.step, 1);
  assert.deepEqual(
    [state.positions[0], state.positions[2], state.positions[3]],
    [0, 0, 1],
  );
  assert.equal(state.positions[1], fall);
  assert.equal(state.positions[4], fall);
});

test("drives a translating sheet by its start-of-step air speed and replays on a reverse seek", () => {
  // A weightless, unconstrained 1 m square of two triangles at y = 2 whose
  // mass is proportional to incidence, so every corner moves alike.
  const panel: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 2, origin: { x: 0, y: 2, z: 0 }, spacing: { u: 1, v: 1 } });
  const domain: IAutoMovieSoftBodyDomain = {
    ...panel,
    solver: { ...panel.solver, gravity: { x: 0, y: 0, z: 0 }, stiffness: { structural: 0, shear: 0, bend: 0 } },
    mass: [1, 2, 2, 1],
    aerodynamics: { wind: { mean: { x: 0, y: 0, z: -2 } }, drag: 1, lift: 0, twoSided: false },
  };
  assert.ok(validateSoftBodyDomain({ domain }).success);
  const dt: number = domain.solver.fixedStepDuration;
  const rho: number = 1.225;
  const first: number = (rho * dt) / 3;
  const second: number = first + (rho * (2 - first) ** 2 * dt) / 12;
  const translate = prepareSimulateSoftBody(domain);
  const displaced = (state: IAutoMovieSoftBodyState, z: number): void =>
    state.positions.forEach((coordinate: number, i: number): void =>
      assert.ok(nclose(coordinate, domain.rest[i]! + (i % 3 === 2 ? z : 0), 1e-12), `coordinate ${i}`),
    );
  displaced(translate(2), -(first + second) * dt);
  displaced(translate(1), -first * dt);
});

describe("a strip dropped onto colliders", () => {
  /** A strip's solver at dt = 1/64 with the given vertical gravity, iterations and step budget. */
  const solver = (gravity: number, iterations: number, maxSteps: number): IAutoMovieSoftBodyDomain["solver"] => ({
    fixedStepDuration: 0.015625,
    gravity: { x: 0, y: gravity, z: 0 },
    drag: 0,
    iterations,
    stiffness: { structural: 1, shear: 1, bend: 1 },
    referenceSpeed: 4,
    maxSteps,
  });
  /** An unanchored two-particle strip a quarter metre long dropped onto the colliders for some steps. */
  const drop = (colliders: IAutoMovieSoftCollider[], steps: number = 64): IAutoMovieSoftBodyState =>
    prepareSimulateSoftBody(
      softPanel({ columns: 1, rows: 2, spacing: { u: 0.25, v: 0.25 }, overrides: { id: "dropper", solver: solver(-8, 2, 512), colliders } }),
    )(steps);

  test("holds a strip at a half-space offset with a non-unit normal normalized", () => {
    const floor = drop([{ kind: "plane", id: "floor", normal: { x: 0, y: 2, z: 0 }, offset: -0.5 }]);
    assert.ok(Object.is(floor.positions[4], -0.5));
    assert.ok(nclose(floor.positions[1]!, -0.25, 0.01));
    assert.equal(floor.contacts, 1);
  });

  test("escapes a tilted half-space along its own normal", () => {
    const ramp = drop([{ kind: "plane", id: "ramp", normal: { x: 1, y: 1, z: 0 }, offset: -0.5 }]);
    assert.ok(nclose(Math.SQRT1_2 * (ramp.positions[0]! + ramp.positions[1]!), -0.5, 1e-6));
    assert.ok(ramp.positions[0]! > 0 && ramp.positions[1]! < 0);
  });

  test("projects a resting particle to exactly a ball's radius", () => {
    const ball = drop([
      { kind: "sphere", id: "bolster", center: { x: 0, y: -1, z: 0 }, radius: 0.375 },
      { kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: -1 },
    ]);
    assert.ok(nclose(Math.hypot(ball.positions[3]!, ball.positions[4]! + 1, ball.positions[5]!), 0.375, 1e-6));
    assert.ok(Object.is(ball.positions[4], -0.625));
    assert.equal(ball.contacts, 1);
  });

  test("lifts a particle at a ball's centre upward, and refuses that authoring", () => {
    const buried: IAutoMovieSoftBodyDomain = softPanel({
      columns: 1,
      rows: 2,
      overrides: {
        id: "buried",
        solver: solver(0, 1, 8),
        colliders: [{ kind: "sphere", id: "core", center: { x: 0, y: 0, z: 0 }, radius: 0.5 }],
      },
    });
    assert.ok(Object.is(prepareSimulateSoftBody(buried)(1).positions[1], 0.5));
    assert.ok(hasViolation(validateSoftBodyDomain({ domain: buried }), "type", "colliders[0]"));
  });

  test("escapes a box by its least-penetrated face from either side and ignores a distant box", () => {
    const crate = drop([{ kind: "box", id: "crate", min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: -0.5, z: 1 } }]);
    assert.ok(Object.is(crate.positions[4], -0.5));
    assert.ok(Object.is(crate.positions[3], 0));
    assert.equal(crate.contacts, 1);

    // Pressed upward into a beam, the strip leaves by the underside it entered.
    const canopy = prepareSimulateSoftBody(
      softPanel({
        columns: 1,
        rows: 2,
        overrides: {
          id: "canopy",
          solver: solver(8, 2, 512),
          colliders: [{ kind: "box", id: "beam", min: { x: -1, y: 0.5, z: -1 }, max: { x: 1, y: 1.5, z: 1 } }],
        },
      }),
    )(64);
    assert.ok(Object.is(canopy.positions[1], 0.5));
    assert.equal(canopy.contacts, 1);

    const missed = drop([{ kind: "box", id: "elsewhere", min: { x: 4, y: 4, z: 4 }, max: { x: 5, y: 5, z: 5 } }], 8);
    assert.equal(missed.contacts, 0);
    assert.ok(missed.positions[1]! < 0);
  });
});

test("keeps every particle of a one-sweep hung sheet within its geodesic tether, which the lattice alone overstretches", () => {
  // Jolt's long-range attachments; standard gravity, m/s^2 (CGPM 1901), quadrupled.
  const G: number = 9.80665;
  const [columns, rows, spacing] = [4, 12, 0.1];
  // The worst ratio of a particle's distance from its column's top anchor to the rest length down the column.
  const stretch = (tethered: boolean): number => {
    const domain: IAutoMovieSoftBodyDomain = softPanel({
      columns,
      rows,
      spacing: { u: spacing, v: spacing },
      overrides: {
        solver: {
          fixedStepDuration: 1 / 60,
          gravity: { x: 0, y: -4 * G, z: 0 },
          drag: 0,
          iterations: 1,
          stiffness: { structural: 1, shear: 1, bend: 1 },
          compliance: { structural: 0, shear: 0, bend: 0 },
          referenceSpeed: 4,
          maxSteps: 120,
        },
        mass: new Array(columns * rows).fill(1),
        anchors: Array.from({ length: columns }, (_, column): IAutoMovieSoftAnchor => ({ id: `top-${column}`, particle: column, position: null })),
        ...(tethered ? { tethers: { distance: "geodesic", stretch: 1 } as const } : {}),
      },
    });
    const positions = prepareSimulateSoftBody(domain)(120).positions;
    let worst: number = 0;
    for (let row: number = 1; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column)
        worst = Math.max(worst, softBodyParticleDistance(positions, column, row * columns + column) / (row * spacing));
    return worst;
  };
  assert.ok(stretch(false) > 1.05);
  assert.ok(stretch(true) <= 1 + 1e-12);
});

describe("dihedral bending", () => {
  // A 3 x 2 sheet hinged along column 1 (the z axis): column 0 along -x, column 2
  // turned `fold` from +x. Columns 0 and 1 are held with column 0 turned 0.1 rad
  // about the hinge; the share is how far column 2 follows in one step.
  const [h, s, delta, dt] = [0.2, 0.2, 0.1, 1 / 60];
  function share(fold: number, dihedral: boolean): number {
    const angles: readonly number[] = [Math.PI, 0, fold];
    const rest: number[] = [];
    for (let row: number = 0; row < 2; ++row)
      for (let column: number = 0; column < 3; ++column)
        rest.push(column === 1 ? 0 : h * Math.cos(angles[column]!), column === 1 ? 0 : h * Math.sin(angles[column]!), row * s);
    const positions = prepareSimulateSoftBody({
      ...softPanel({ columns: 3, rows: 2 }),
      solver: {
        fixedStepDuration: dt,
        gravity: { x: 0, y: 0, z: 0 },
        drag: 0,
        iterations: 1,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: { structural: 0, shear: 0, bend: 1e-3, ...(dihedral ? { dihedral: 25 * dt * dt } : {}) },
        referenceSpeed: 1,
        maxSteps: 1,
      },
      rest,
      mass: new Array(6).fill(1),
      anchors: [0, 1, 3, 4].map((particle): IAutoMovieSoftAnchor => ({
        id: `held-${particle}`,
        particle,
        position: particle % 3 === 0 ? { x: h * Math.cos(Math.PI + delta), y: h * Math.sin(Math.PI + delta), z: rest[particle * 3 + 2]! } : null,
      })),
    })(1).positions;
    const turned = [2, 5].reduce((sum, particle) => sum + Math.atan2(positions[particle * 3 + 1]!, positions[particle * 3]!) - fold, 0);
    return turned / 2 / delta;
  }

  test("turns the free half by the same share whether the rest is flat or folded 60 degrees", () => {
    const [flat, folded] = [share(0, true), share(Math.PI / 3, true)];
    assert.ok(flat > 0.1 && flat < 1);
    assert.ok(nclose(flat, folded, 1e-9));
  });

  test("differs from the second-neighbour distance bend, whose share depends on the rest fold", () => {
    const [flat, folded] = [share(0, false), share(Math.PI / 3, false)];
    assert.ok(Math.abs(flat - folded) > 0.25 * Math.max(Math.abs(flat), Math.abs(folded)));
  });
});

test("refuses body capsules when the replay is read, not when it is prepared", () => {
  const simulate: (step: number) => IAutoMovieSoftBodyState =
    prepareSimulateSoftBody({
      ...pair(),
      colliders: [
        {
          kind: "body-capsule",
          id: "forearm",
          actor: "hero",
          capsule: { from: "leftLowerArm", to: "leftHand", radius: 0.04 },
        },
      ],
    });
  assert.throws(() => simulate(0), {
    message:
      'soft body "pair" needs resolved moving boundaries for body capsules',
  });
});

test("refuses a skin when the replay is read", () => {
  const simulate: (step: number) => IAutoMovieSoftBodyState =
    prepareSimulateSoftBody({
      ...pair(),
      skin: {
        actor: "hero",
        particles: [
          {
            particle: 0,
            weights: [{ bone: "chest", weight: 1 }],
            maxDistance: 0.1,
          },
        ],
      },
    });
  assert.throws(() => simulate(0), {
    message: 'soft body "pair" needs resolved moving boundaries for its skin',
  });
});

test("admits a null skin as no skin", () => {
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody({
    ...pair(),
    skin: null,
  })(0);
  assert.equal(state.step, 0);
});
