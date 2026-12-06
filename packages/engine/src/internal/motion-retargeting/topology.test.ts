import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { topology } from "./topology";

describe("topology", () => {
  test("indexes each bone's earlier parent, -1 for a root", () => {
    const bones = [{ id: "root", parent: null }, { id: "a", parent: "root" }, { id: "b", parent: "a" }] as never;
    assert.deepEqual(topology(bones), [-1, 0, 1]);
  });
  test("marks a repeated id, a missing parent and a parent listed later with -2", () => {
    const bones = [{ id: "a", parent: "c" }, { id: "b", parent: null }, { id: "b", parent: null }, { id: "c", parent: "x" }] as never;
    assert.deepEqual(topology(bones), [-2, -1, -2, -2]);
  });
});
