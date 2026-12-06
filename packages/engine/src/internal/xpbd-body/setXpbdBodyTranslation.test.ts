import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { setXpbdBodyTranslation } from "./setXpbdBodyTranslation";

describe("setXpbdBodyTranslation", () => {
  test("places the body at the position, keeps its orientation and resets the previous center", () => {
    const orientation = { x: 0, y: 0, z: 0, w: 1 };
    const placed: [IAutoMovieVector3, IAutoMovieQuaternion][] = [];
    const body = {
      orientation,
      center: { x: 0, y: 0, z: 0 },
      previousCenter: { x: -1, y: -1, z: -1 },
      place(position: IAutoMovieVector3, rotation: IAutoMovieQuaternion): void {
        placed.push([position, rotation]);
        this.center = { x: position.x, y: position.y + 0.5, z: position.z };
      },
    };
    setXpbdBodyTranslation(body as unknown as AutoMovieEngineXpbdBody, { x: 1, y: 2, z: 3 });
    assert.deepEqual(placed, [[{ x: 1, y: 2, z: 3 }, orientation]]);
    assert.deepEqual(body.previousCenter, { x: 1, y: 2.5, z: 3 });
    assert.notEqual(body.previousCenter, body.center);
  });
});
