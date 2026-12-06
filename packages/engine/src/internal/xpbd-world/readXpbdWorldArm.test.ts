import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdWorldArm } from "./readXpbdWorldArm";

describe("readXpbdWorldArm", () => {
  test("turns a local offset by the body's orientation", () => {
    const body = { orientation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } } as unknown as AutoMovieEngineXpbdBody;
    const arm = readXpbdWorldArm(body, { x: 2, y: 0, z: 0.5 });
    assert.ok(Math.abs(arm.x) < 1e-12 && Math.abs(arm.y - 2) < 1e-12 && Math.abs(arm.z - 0.5) < 1e-12);
  });
});
