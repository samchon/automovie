import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshConstraintsKey } from "./solidMeshConstraintsKey";

describe("solidMeshConstraintsKey", () => {
  test("names an edge and its reversal alike, with the turn read from the lower end", () => {
    assert.equal(solidMeshConstraintsKey({ a: 4, b: 9, turn: 1 }), "4/9/1");
    assert.equal(solidMeshConstraintsKey({ a: 9, b: 4, turn: -1 }), "4/9/1");
  });
});
