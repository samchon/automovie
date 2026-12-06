import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdBodyNextTranslation } from "./readXpbdBodyNextTranslation";

describe("readXpbdBodyNextTranslation", () => {
  const current = { x: 1, y: 2, z: 3 };
  const next = { x: 1.5, y: 2, z: 3 };

  test("copies a scheduled next position", () => {
    const body = { next: { position: next }, translation: () => current } as unknown as AutoMovieEngineXpbdBody;
    const read = readXpbdBodyNextTranslation(body);
    assert.deepEqual(read, next);
    assert.notEqual(read, next);
  });

  test("reads the current translation with nothing scheduled", () => {
    const body = { next: undefined, translation: () => current } as unknown as AutoMovieEngineXpbdBody;
    assert.equal(readXpbdBodyNextTranslation(body), current);
  });
});
