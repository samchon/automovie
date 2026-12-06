import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { angularXpbdRotationCorrectionMatrix } from "./angularXpbdRotationCorrectionMatrix";

describe("angularXpbdRotationCorrectionMatrix", () => {
  const frozen = [1, 0, 0, 0, 2, 0, 0, 0, 3];
  const body = (dynamic: boolean): AutoMovieEngineXpbdBody =>
    ({ dynamic, frozen }) as unknown as AutoMovieEngineXpbdBody;

  test("copies a dynamic body's frozen inverse inertia", () => {
    const matrix = angularXpbdRotationCorrectionMatrix(body(true));
    assert.deepEqual(matrix, frozen);
    assert.notEqual(matrix, frozen);
  });

  test("gives the world and a non-dynamic body no rotation correction", () => {
    const zero = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    assert.deepEqual(angularXpbdRotationCorrectionMatrix(null), zero);
    assert.deepEqual(angularXpbdRotationCorrectionMatrix(body(false)), zero);
  });
});
