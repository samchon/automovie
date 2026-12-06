import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { setXpbdBodyNextTranslation } from "./setXpbdBodyNextTranslation";

describe("setXpbdBodyNextTranslation", () => {
  const position = { x: 1, y: 2, z: 3 };

  test("schedules the position at the current rotation", () => {
    const rotation = { x: 0, y: 0, z: 0, w: 1 };
    const body = { next: undefined, rotation: () => rotation } as unknown as AutoMovieEngineXpbdBody;
    setXpbdBodyNextTranslation(body, position);
    assert.deepEqual(body.next, { position, rotation });
    assert.notEqual(body.next!.position, position);
  });

  test("keeps a scheduled rotation", () => {
    const rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const body = {
      next: { position: { x: 0, y: 0, z: 0 }, rotation },
      rotation: () => ({ x: 0, y: 0, z: 0, w: 1 }),
    } as unknown as AutoMovieEngineXpbdBody;
    setXpbdBodyNextTranslation(body, position);
    assert.equal(body.next!.rotation, rotation);
    assert.deepEqual(body.next!.position, position);
  });
});
