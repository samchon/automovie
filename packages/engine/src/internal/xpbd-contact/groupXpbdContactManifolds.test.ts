import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { groupXpbdContactManifolds } from "./groupXpbdContactManifolds";

describe("groupXpbdContactManifolds", () => {
  const contact = (pair: string, sensor: boolean = false): AutoMovieEngineXpbdWorld.IContact =>
    ({ pair, a: { sensor }, b: { sensor: false } }) as unknown as AutoMovieEngineXpbdWorld.IContact;

  test("groups consecutive contacts of one pair", () => {
    const a1 = contact("a");
    const a2 = contact("a");
    const b1 = contact("b");
    const a3 = contact("a");
    assert.deepEqual(groupXpbdContactManifolds([a1, a2, b1, a3]), [[a1, a2], [b1], [a3]]);
  });

  test("drops sensor contacts", () => {
    const solid = contact("a");
    assert.deepEqual(groupXpbdContactManifolds([contact("a", true), solid, contact("a", true)]), [[solid]]);
  });
});
