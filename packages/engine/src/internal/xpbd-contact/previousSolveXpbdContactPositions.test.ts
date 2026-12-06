import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { previousSolveXpbdContactPositions } from "./previousSolveXpbdContactPositions";

describe("previousSolveXpbdContactPositions", () => {
  test("places a body-local offset at the body's previous pose", () => {
    const body = {
      center: { x: 9, y: 9, z: 9 },
      orientation: { x: 0, y: 0, z: 0, w: 1 },
      previousCenter: { x: 1, y: 0, z: 0 },
      previousOrientation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    } as unknown as AutoMovieEngineXpbdBody;
    const point = previousSolveXpbdContactPositions(body, { x: 2, y: 0, z: 0.5 });
    assert.ok(Math.abs(point.x - 1) < 1e-12 && Math.abs(point.y - 2) < 1e-12 && Math.abs(point.z - 0.5) < 1e-12);
  });
});
