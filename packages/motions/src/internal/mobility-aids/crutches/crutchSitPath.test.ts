import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../test/src/support/unit";
import { prepareCarriedCrutch } from "./prepareCarriedCrutch";
import { prepareCrutchFoldClearance } from "./prepareCrutchFoldClearance";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("crutch sit path", () => {
  it("holds both endpoints and lifts the crutch four centimetres midway", () => {
    const from: IAutoMovieRigidTransform = {
      position: { x: 1, y: 0.2, z: 0 },
      rotation: IDENTITY,
    };
    const to: IAutoMovieRigidTransform = {
      position: { x: 3, y: 0.2, z: 0 },
      rotation: IDENTITY,
    };
    const read = prepareCarriedCrutch(from, to);
    assert.deepEqual(read(-1), from);
    assert.deepEqual(read(2), to);
    const midway = read(0.5);
    assert.equal(midway.position.x, 2);
    assert.ok(Math.abs(midway.position.y - 0.24) < 1e-10);
    assert.equal(midway.position.z, 0);
  });

  it("leaves an already reachable frame in place and clears a folded wrist", () => {
    const frame: IAutoMovieRigidTransform = {
      position: { x: 1, y: 0, z: 2 },
      rotation: IDENTITY,
    };
    const shoulder = { x: 0, y: 0, z: 0 };
    const solve = prepareCrutchFoldClearance({ x: 1, y: 0, z: 0 }, 0.2, 0.05);
    assert.equal(solve(frame, shoulder, { x: 0.4, y: 0, z: 0 }), frame);
    const cleared = solve(frame, shoulder, { x: 0, y: -0.15, z: 0 });
    assert.ok(Math.abs(cleared.position.x - 1.2) < 1e-10);
    assert.equal(cleared.position.y, 0);
    assert.equal(cleared.position.z, 2);
    assert.equal(cleared.rotation, IDENTITY);
  });
});
