import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { prepareSolvePhysicalCompliantContacts } from "./prepareSolvePhysicalCompliantContacts";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const SPHERE: IAutoMoviePhysicalShape = {
  kind: "sphere",
  id: "ball",
  material: "soft",
  radius: 1,
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
};

describe("prepareSolvePhysicalCompliantContacts", (): void => {
  test("solves compliant sensor overlaps once per unordered pair and applies scaled impulses", (): void => {
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: 0, z: 0 });
    const bodyA = world.createBody(true, { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY });
    bodyA.setMass(2, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, IDENTITY);
    const bodyB = world.createBody(false, { position: { x: 1.5, y: 0, z: 0 }, rotation: IDENTITY });

    const colA = world.createCollider(bodyA, SPHERE, 0.5, 0, true);
    const colB = world.createCollider(bodyB, SPHERE, 0.5, 0, false);

    // Step 0 updates broadphase overlaps without moving the bodies when timestep = 1/60 and forces = 0.
    world.prepareStep()();

    const surfaces = [];
    surfaces[colA.handle] = {
      body: "actor-a",
      compliance: 0.01,
      damping: 0,
      friction: 0,
      gain: 1,
    };
    surfaces[colB.handle] = {
      body: "ground",
      compliance: 0,
      damping: 0,
      friction: 0,
      gain: 1,
    };

    const solve = prepareSolvePhysicalCompliantContacts(world, surfaces, 0.1);
    const measurements = solve(0.5);
    assert.equal(measurements.length, 1);

    // Overlap depth is -(2 - 1.5) = -0.5 m along normal (+1, 0, 0) from A toward B.
    // With dt = 0.1, damping = 0, inverseMass = 0.5, compliance = 0.01 (secondWeight = 0):
    // impulse = (0.1 * 0.5) / (0.01 * 1 + 0.01 * 0.5) = 0.05 / 0.015 = 10 / 3 N*s.
    const m = measurements[0]!;
    assert.equal(m.handle, colA.handle);
    assert.equal(m.other, colB.handle);
    assert.equal(m.time, 0.5);
    assert.ok(Math.abs(m.separation + 0.5) <= 1e-12);
    assert.ok(Math.abs(m.impulse - 10 / 3) <= 1e-12, `impulse ${m.impulse}`);
    // Dynamic body A receives -impulse along +X, pushing its velocity to -(10/3)/2 = -5/3 m/s.
    assert.ok(Math.abs(bodyA.velocity.x + 5 / 3) <= 1e-12, `velocity.x ${bodyA.velocity.x}`);
    assert.equal(m.appliedImpulse.b, 0);
  });

  test("ignores same-body pairs and stiff-only pairs with zero compliance on both surfaces", (): void => {
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: 0, z: 0 });
    const bodyA = world.createBody(true, { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY });
    bodyA.setMass(1, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, IDENTITY);
    const bodyB = world.createBody(true, { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY });
    bodyB.setMass(1, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, IDENTITY);

    const colA = world.createCollider(bodyA, SPHERE, 0, 0, true);
    const colB = world.createCollider(bodyB, SPHERE, 0, 0, true);
    world.prepareStep()();
    assert.equal(world.intersections().length, 1);

    const sameBodySurfaces = [];
    sameBodySurfaces[colA.handle] = { body: "same", compliance: 0.01, damping: 0, friction: 0, gain: 1 };
    sameBodySurfaces[colB.handle] = { body: "same", compliance: 0.01, damping: 0, friction: 0, gain: 1 };
    const sameBody = prepareSolvePhysicalCompliantContacts(world, sameBodySurfaces, 0.1);
    assert.deepEqual(sameBody(0), []);

    const bothStiffSurfaces = [];
    bothStiffSurfaces[colA.handle] = { body: "a", compliance: 0, damping: 0, friction: 0, gain: 1 };
    bothStiffSurfaces[colB.handle] = { body: "b", compliance: 0, damping: 0, friction: 0, gain: 1 };
    const bothStiff = prepareSolvePhysicalCompliantContacts(world, bothStiffSurfaces, 0.1);
    assert.deepEqual(bothStiff(0), []);
    assert.notEqual(colA.handle, colB.handle);
  });
});
