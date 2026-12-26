import type { IAutoMovieMeshPhysicalSource } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { preparePhysicalSources } from "./preparePhysicalSources";

/** Every point of a table in turn. */
function listPoints(sources: readonly IAutoMovieMeshPhysicalSource[]): [string, number][] {
  const { count, at } = preparePhysicalSources(sources);
  return Array.from({ length: count }, (_, reference) => {
    const { domain, id } = at(reference);
    return [domain, id];
  });
}

describe("preparePhysicalSources", () => {
  test("counts the points through every run", () => {
    assert.deepEqual(
      listPoints([{ domain: "a", id: 9 }, { domain: "b", id: 4, count: 3 }, { domain: "a", id: 2, count: 1 }, { domain: "c", id: 0, count: 2 }]),
      [["a", 9], ["b", 4], ["b", 5], ["b", 6], ["a", 2], ["c", 0], ["c", 1]],
    );
  });

  test("reads single points in their own order", () => {
    assert.deepEqual(listPoints([{ domain: "a", id: 9 }, { domain: "a", id: 1 }]), [["a", 9], ["a", 1]]);
    assert.deepEqual(listPoints([]), []);
  });
});
