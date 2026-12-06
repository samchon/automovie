import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdBodyInverseMass } from "./readXpbdBodyInverseMass";

describe("readXpbdBodyInverseMass", () => {
  const body = (dynamic: boolean, bodyMass: number): AutoMovieEngineXpbdBody =>
    ({ dynamic, bodyMass }) as unknown as AutoMovieEngineXpbdBody;

  test("inverts a dynamic body's mass", () => {
    assert.equal(readXpbdBodyInverseMass(body(true, 4)), 0.25);
  });

  test("gives a kinematic or massless body infinite mass", () => {
    assert.equal(readXpbdBodyInverseMass(body(false, 4)), 0);
    assert.equal(readXpbdBodyInverseMass(body(true, 0)), 0);
  });
});
