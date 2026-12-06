import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { setXpbdBodyRotation } from "./setXpbdBodyRotation";

describe("setXpbdBodyRotation", () => {
  test("places the body at its translation with the rotation and resets the previous frame", () => {
    const translation = { x: 1, y: 2, z: 3 };
    const rotation = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const placed: [IAutoMovieVector3, IAutoMovieQuaternion][] = [];
    const body = {
      center: { x: 0, y: 0, z: 0 },
      orientation: { x: 0, y: 0, z: 0, w: 1 },
      previousCenter: { x: 9, y: 9, z: 9 },
      previousOrientation: { x: 1, y: 0, z: 0, w: 0 },
      translation: () => translation,
      place(position: IAutoMovieVector3, turn: IAutoMovieQuaternion): void {
        placed.push([position, turn]);
        this.center = { x: position.x, y: position.y + 0.5, z: position.z };
        this.orientation = turn;
      },
    };
    setXpbdBodyRotation(body as unknown as AutoMovieEngineXpbdBody, rotation);
    assert.deepEqual(placed, [[translation, rotation]]);
    assert.deepEqual(body.previousCenter, { x: 1, y: 2.5, z: 3 });
    assert.deepEqual(body.previousOrientation, rotation);
    assert.notEqual(body.previousOrientation, body.orientation);
  });
});
