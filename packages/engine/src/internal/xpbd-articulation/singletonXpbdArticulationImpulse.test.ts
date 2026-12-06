import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { singletonXpbdArticulationImpulse } from "./singletonXpbdArticulationImpulse";

describe("singletonXpbdArticulationImpulse", () => {
  test("roots a one-body tree at the body's center", () => {
    const center = { x: 1, y: 2, z: 3 };
    const body = { handle: 2, dynamic: false, center } as unknown as AutoMovieEngineXpbdBody;
    const tree = singletonXpbdArticulationImpulse(body);
    assert.equal(tree.origin, center);
    assert.equal(tree.free, false);
    assert.equal(tree.states.length, 1);
    assert.equal(tree.states[0]!.body, body);
    assert.deepEqual(tree.edges, []);
    assert.equal(tree.places[2], 0);
    assert.equal(tree.places.length, 3);
  });
});
