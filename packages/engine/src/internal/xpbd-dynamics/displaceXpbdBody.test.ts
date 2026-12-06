import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { displaceXpbdBody } from "./displaceXpbdBody";

describe("displaceXpbdBody", () => {
  const body = (dynamic: boolean) => ({
    dynamic,
    center: { x: 1, y: 1, z: 1 },
    orientation: { x: 0, y: 0, z: 0, w: 1 },
  });

  test("moves and turns a dynamic body", () => {
    const moved = body(true);
    displaceXpbdBody(moved as unknown as AutoMovieEngineXpbdBody, { x: 0.5, y: 0, z: -1 }, { x: 0, y: 0.2, z: 0 });
    assert.deepEqual(moved.center, { x: 1.5, y: 1, z: 0 });
    assert.ok(moved.orientation.y > 0);
    assert.ok(Math.abs(Math.hypot(moved.orientation.x, moved.orientation.y, moved.orientation.z, moved.orientation.w) - 1) < 1e-12);
  });

  test("leaves a kinematic body alone", () => {
    const kinematic = body(false);
    displaceXpbdBody(kinematic as unknown as AutoMovieEngineXpbdBody, { x: 0.5, y: 0, z: 0 }, { x: 0, y: 0.2, z: 0 });
    assert.deepEqual(kinematic, body(false));
  });
});
