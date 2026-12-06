import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { setXpbdBodyNextRotation } from "./setXpbdBodyNextRotation";

describe("setXpbdBodyNextRotation", () => {
  const rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

  test("schedules the rotation at the current translation", () => {
    const translation = { x: 1, y: 2, z: 3 };
    const body = { next: undefined, translation: () => translation } as unknown as AutoMovieEngineXpbdBody;
    setXpbdBodyNextRotation(body, rotation);
    assert.deepEqual(body.next, { position: translation, rotation });
    assert.notEqual(body.next!.rotation, rotation);
  });

  test("keeps a scheduled position", () => {
    const position = { x: 4, y: 5, z: 6 };
    const body = {
      next: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      translation: () => ({ x: 0, y: 0, z: 0 }),
    } as unknown as AutoMovieEngineXpbdBody;
    setXpbdBodyNextRotation(body, rotation);
    assert.equal(body.next!.position, position);
    assert.deepEqual(body.next!.rotation, rotation);
  });
});
