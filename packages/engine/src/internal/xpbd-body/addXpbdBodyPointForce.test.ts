import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { addXpbdBodyPointForce } from "./addXpbdBodyPointForce";

describe("addXpbdBodyPointForce", () => {
  test("adds the force and its moment about the center of mass", () => {
    const forces: IAutoMovieVector3[] = [];
    const torques: IAutoMovieVector3[] = [];
    const body = {
      center: { x: 1, y: 0, z: 0 },
      addForce: (force: IAutoMovieVector3): number => forces.push(force),
      addTorque: (torque: IAutoMovieVector3): number => torques.push(torque),
    } as unknown as AutoMovieEngineXpbdBody;
    addXpbdBodyPointForce(body, { x: 0, y: 3, z: 0 }, { x: 3, y: 0, z: 0 });
    assert.deepEqual(forces, [{ x: 0, y: 3, z: 0 }]);
    // (2, 0, 0) x (0, 3, 0) = (0, 0, 6)
    assert.equal(torques.length, 1);
    assert.equal(torques[0]!.z, 6);
    assert.equal(Math.abs(torques[0]!.x) + Math.abs(torques[0]!.y), 0);
  });
});
