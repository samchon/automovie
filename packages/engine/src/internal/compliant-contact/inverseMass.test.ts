import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { inverseMass } from "./inverseMass";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("inverseMass", () => {
  it("adds the rotational term of the lever about the centre of mass", () => {
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: 0, z: 0 });
    const body = world.createBody(true, { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY });
    body.setMass(2, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 4 }, IDENTITY);
    // r = (1, 0, 0), n = (0, 1, 0): r x n = (0, 0, 1), so 1/2 + 1/4 = 0.75;
    // through the centre the lever vanishes and only 1/2 remains. The native
    // solver stores mass properties in single precision.
    const n = { x: 0, y: 1, z: 0 };
    assert.ok(Math.abs(inverseMass(body, { x: 1, y: 0, z: 0 }, n) - 0.75) < 1e-7);
    assert.ok(Math.abs(inverseMass(body, { x: 0, y: 0, z: 0 }, n) - 0.5) < 1e-7);
  });

  it("is zero for a kinematic body", () => {
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: 0, z: 0 });
    const body = world.createBody(false, { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY });
    assert.equal(inverseMass(body, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), 0);
  });
});
