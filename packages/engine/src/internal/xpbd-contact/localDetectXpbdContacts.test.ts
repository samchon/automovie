import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { localDetectXpbdContacts } from "./localDetectXpbdContacts";

describe("localDetectXpbdContacts", () => {
  test("reads a world point in the body's frame about its center of mass", () => {
    const body = {
      center: { x: 1, y: 0, z: 0 },
      orientation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    } as unknown as AutoMovieEngineXpbdBody;
    const local = localDetectXpbdContacts(body, { x: 1, y: 2, z: 0.5 });
    assert.ok(Math.abs(local.x - 2) < 1e-12 && Math.abs(local.y) < 1e-12 && Math.abs(local.z - 0.5) < 1e-12);
  });
});
