import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readPhysicalFrame } from "./readPhysicalFrame";

describe("readPhysicalFrame", () => {
  test("copies the bone origin's pose, its point velocity and the angular velocity", () => {
    const translation = { x: 1, y: 2, z: 3 };
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const angular = { x: 0, y: 1, z: 0 };
    const asked: IAutoMovieVector3[] = [];
    const body = {
      translation: () => translation,
      rotation: () => rotation,
      angvel: () => angular,
      velocityAtPoint: (point: IAutoMovieVector3): IAutoMovieVector3 => {
        asked.push(point);
        return { x: point.z, y: 0, z: -point.x };
      },
    } as unknown as AutoMovieEngineXpbdBody;
    const frame = readPhysicalFrame(body);
    assert.deepEqual(frame, {
      position: translation,
      rotation,
      velocity: { x: 3, y: 0, z: -1 },
      angularVelocity: angular,
    });
    assert.deepEqual(asked, [translation]);
    assert.notEqual(frame.position, translation);
    assert.notEqual(frame.rotation, rotation);
    assert.notEqual(frame.angularVelocity, angular);
  });
});
