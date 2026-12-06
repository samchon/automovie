import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdBodyTranslation } from "./readXpbdBodyTranslation";

describe("readXpbdBodyTranslation", () => {
  test("reads the bone origin from the center of mass and its turned offset", () => {
    const body = {
      center: { x: 1, y: 2, z: 0 },
      orientation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      centerOfMass: { x: 0.5, y: 0, z: 0 },
    } as unknown as AutoMovieEngineXpbdBody;
    const origin = readXpbdBodyTranslation(body);
    assert.ok(Math.abs(origin.x - 1) < 1e-12 && Math.abs(origin.y - 1.5) < 1e-12 && Math.abs(origin.z) < 1e-12);
  });
});
