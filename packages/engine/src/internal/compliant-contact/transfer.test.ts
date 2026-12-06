import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { transfer } from "./transfer";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("transfer", () => {
  it("scales the combined impulse by a dynamic body's gain", () => {
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: 0, z: 0 });
    const body = world.createBody(true, { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY });
    body.setMass(1, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, IDENTITY);
    assert.deepEqual(transfer(body, { x: 2, y: -4, z: 6 }, -0.5), { x: -1, y: 2, z: -3 });
  });

  it("gives a kinematic body nothing", () => {
    const world = new AutoMovieEngineXpbdWorld({ x: 0, y: 0, z: 0 });
    const body = world.createBody(false, { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY });
    assert.equal(transfer(body, { x: 2, y: -4, z: 0 }, -0.5), null);
  });
});
