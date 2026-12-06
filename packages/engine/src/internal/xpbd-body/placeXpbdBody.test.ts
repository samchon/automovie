import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { placeXpbdBody } from "./placeXpbdBody";

describe("placeXpbdBody", () => {
  test("sets the normalized orientation and the center of mass from the bone origin", () => {
    const body = {
      center: { x: 0, y: 0, z: 0 },
      orientation: { x: 0, y: 0, z: 0, w: 1 },
      centerOfMass: { x: 0.5, y: 0, z: 0 },
    };
    placeXpbdBody(body as unknown as AutoMovieEngineXpbdBody, { x: 1, y: 2, z: 0 }, { x: 0, y: 0, z: 2, w: 2 });
    assert.ok(Math.abs(body.orientation.z - Math.SQRT1_2) < 1e-12 && Math.abs(body.orientation.w - Math.SQRT1_2) < 1e-12);
    assert.ok(Math.abs(body.center.x - 1) < 1e-12 && Math.abs(body.center.y - 2.5) < 1e-12 && Math.abs(body.center.z) < 1e-12);
  });
});
