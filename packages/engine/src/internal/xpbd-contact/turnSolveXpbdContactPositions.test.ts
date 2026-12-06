import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { turnSolveXpbdContactPositions } from "./turnSolveXpbdContactPositions";

describe("turnSolveXpbdContactPositions", () => {
  const body = (orientation: object, previousOrientation: object): AutoMovieEngineXpbdBody =>
    ({ orientation, previousOrientation }) as unknown as AutoMovieEngineXpbdBody;

  test("reads twice the vector part of the step's rotation", () => {
    const angle = 0.02;
    const turn = turnSolveXpbdContactPositions(
      body({ x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) }, { x: 0, y: 0, z: 0, w: 1 }),
    );
    assert.ok(Math.abs(turn.y - 2 * Math.sin(angle / 2)) < 1e-15);
    assert.equal(Math.abs(turn.x) + Math.abs(turn.z), 0);
  });

  test("takes the short way when the quaternions lie in opposite hemispheres", () => {
    const angle = 0.02;
    const turn = turnSolveXpbdContactPositions(
      body({ x: 0, y: -Math.sin(angle / 2), z: 0, w: -Math.cos(angle / 2) }, { x: 0, y: 0, z: 0, w: 1 }),
    );
    assert.ok(Math.abs(turn.y - 2 * Math.sin(angle / 2)) < 1e-15);
  });
});
