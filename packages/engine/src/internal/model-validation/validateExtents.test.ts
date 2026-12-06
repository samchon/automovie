import type { IAutoMoviePrimitiveShape, IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateExtents } from "./validateExtents";

function check(shape: object): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const out = { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) };
  validateExtents(shape as IAutoMoviePrimitiveShape, "$g", out as unknown as IAutoMovieViolationAppendSink);
  return items;
}

describe("validateExtents", (): void => {
  test("positive extents of every primitive are valid", (): void => {
    for (const shape of [
      { type: "box", width: 1, height: 1, depth: 1 },
      { type: "sphere", radius: 1 },
      { type: "plane", width: 1, depth: 1 },
      { type: "cylinder", radius: 1, height: 1 },
      { type: "cone", radius: 1, height: 1 },
      { type: "capsule", radius: 1, height: 1 },
    ])
      assert.deepEqual(check(shape), []);
  });

  test("reports each extent of zero or less, by the shape's own fields", (): void => {
    assert.deepEqual(check({ type: "box", width: 0, height: 1, depth: -1 }), [
      ["$g.width", 0],
      ["$g.depth", -1],
    ]);
    assert.deepEqual(check({ type: "plane", width: 1, depth: 0, height: -5 }), [["$g.depth", 0]]);
    assert.deepEqual(check({ type: "capsule", radius: -1, height: 0 }), [
      ["$g.radius", -1],
      ["$g.height", 0],
    ]);
  });
});
