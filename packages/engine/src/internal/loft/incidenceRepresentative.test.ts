import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { incidenceRepresentative } from "./incidenceRepresentative";

describe("incidenceRepresentative", () => {
  test("follows parent links to the component's root", () => {
    const map: Map<string, string> = new Map([
      ["a", "b"],
      ["b", "c"],
      ["c", "c"],
    ]);
    assert.equal(incidenceRepresentative(map, "a"), "c");
  });

  test("compresses every visited link to point at the root", () => {
    const map: Map<string, string> = new Map([
      ["a", "b"],
      ["b", "c"],
      ["c", "d"],
    ]);
    assert.equal(incidenceRepresentative(map, "a"), "d");
    assert.deepEqual([...map], [
      ["a", "d"],
      ["b", "d"],
      ["c", "d"],
    ]);
  });

  test("reads an unlinked key as its own representative, unchanged", () => {
    const map: Map<string, string> = new Map();
    assert.equal(incidenceRepresentative(map, "0:1"), "0:1");
    assert.equal(map.size, 0);
  });
});
