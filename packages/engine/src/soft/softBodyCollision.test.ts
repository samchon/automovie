import type { IAutoMovieSoftBodyDomain, IAutoMovieSoftCollider } from "@automovie/interface";

import { hasViolation } from "../../../../tooling/test-runner/src/support/archetypes/hasViolation";
import { softPanel } from "../../../../tooling/test-runner/src/support/engine/softPanel";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

/** A strip's solver at dt = 1/64 with the given vertical gravity, iterations and step budget. */
function solver(gravity: number, iterations: number, maxSteps: number): IAutoMovieSoftBodyDomain["solver"] {
  return {
    fixedStepDuration: 0.015625,
    gravity: { x: 0, y: gravity, z: 0 },
    drag: 0,
    iterations,
    stiffness: { structural: 1, shear: 1, bend: 1 },
    referenceSpeed: 4,
    maxSteps,
  };
}

/** An unanchored two-particle strip a quarter metre long dropped onto the colliders for some steps. */
function drop(colliders: IAutoMovieSoftCollider[], steps: number = 64) {
  return AutoMovieEngineSoftBody.prepareSimulateSoftBody(
    softPanel({ columns: 1, rows: 2, spacing: { u: 0.25, v: 0.25 }, overrides: { id: "dropper", solver: solver(-8, 2, 512), colliders } }),
  )(steps);
}

describe("AutoMovieEngineSoftBody colliders", () => {
  it("holds a strip at a half-space offset with a non-unit normal normalized", () => {
    const floor = drop([{ kind: "plane", id: "floor", normal: { x: 0, y: 2, z: 0 }, offset: -0.5 }]);
    assert.ok(Object.is(floor.positions[4], -0.5));
    assert.ok(nclose(floor.positions[1]!, -0.25, 0.01));
    assert.equal(floor.contacts, 1);
  });

  it("escapes a tilted half-space along its own normal", () => {
    const ramp = drop([{ kind: "plane", id: "ramp", normal: { x: 1, y: 1, z: 0 }, offset: -0.5 }]);
    assert.ok(nclose(Math.SQRT1_2 * (ramp.positions[0]! + ramp.positions[1]!), -0.5, 1e-6));
    assert.ok(ramp.positions[0]! > 0 && ramp.positions[1]! < 0);
  });

  it("projects a resting particle to exactly a ball's radius", () => {
    const ball = drop([
      { kind: "sphere", id: "bolster", center: { x: 0, y: -1, z: 0 }, radius: 0.375 },
      { kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: -1 },
    ]);
    assert.ok(nclose(Math.hypot(ball.positions[3]!, ball.positions[4]! + 1, ball.positions[5]!), 0.375, 1e-6));
    assert.ok(Object.is(ball.positions[4], -0.625));
    assert.equal(ball.contacts, 1);
  });

  it("lifts a particle at a ball's centre upward, and refuses that authoring", () => {
    const buried = softPanel({
      columns: 1,
      rows: 2,
      overrides: {
        id: "buried",
        solver: solver(0, 1, 8),
        colliders: [{ kind: "sphere", id: "core", center: { x: 0, y: 0, z: 0 }, radius: 0.5 }],
      },
    });
    assert.ok(Object.is(AutoMovieEngineSoftBody.prepareSimulateSoftBody(buried)(1).positions[1], 0.5));
    assert.ok(hasViolation(AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain: buried }), "type", "colliders[0]"));
  });

  it("escapes a box by its least-penetrated face from either side and ignores a distant box", () => {
    const crate = drop([{ kind: "box", id: "crate", min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: -0.5, z: 1 } }]);
    assert.ok(Object.is(crate.positions[4], -0.5));
    assert.ok(Object.is(crate.positions[3], 0));
    assert.equal(crate.contacts, 1);

    // Pressed upward into a beam, the strip leaves by the underside it entered.
    const canopy = AutoMovieEngineSoftBody.prepareSimulateSoftBody(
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
