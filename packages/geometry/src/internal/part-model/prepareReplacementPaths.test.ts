import type {
  IAutoMovieCompilerQueryContext,
  IAutoMoviePartSpace,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";

type Space = IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace>;

function layout(key: string): Space {
  const empty: Space = { type: "space", id: "empty", places: [] };
  const relation = { type: "grid", columns: 2, stepX: 4, stepZ: 4 } as const;
  const selected: Space = {
    type: "space", id: "selected", places: [],
    children: [{
      name: "tier", space: empty,
      repeat: { count: 3, keyPrefix: "row/", relation },
    }],
  };
  return {
    type: "space", id: "hall", places: [],
    children: [{
      name: "aisle", space: empty,
      repeat: { keys: ["first", key], relation, byKey: { [key]: { space: selected } } },
    }],
  };
}

test("direct and prepared paths follow a projected space through keyed overrides and edits", () => {
  const placement: IAutoMovieStagingBody.IPlacement = {
    path: ["aisle", "tier", "bin"], iterations: [1, 2],
  };
  const held = AutoMovieGeometryEnvironment.prepareReplacementPaths(layout("bay/1"));
  for (const key of ["bay/1", "bay/2", "bay/1"]) {
    const space = layout(key);
    const read = AutoMovieGeometryEnvironment.prepareReplacementPaths(space);
    const expected = ["aisle", key, "tier", "row/2", "bin"];
    const path = read(placement);
    assert.deepEqual(path, expected);
    assert.equal(read(placement), path);
    assert.deepEqual(AutoMovieGeometryEnvironment.replacementPath(placement, space), expected);
    assert.deepEqual(held(placement), ["aisle", "bay/1", "tier", "row/2", "bin"]);
    // The first member has no tier repeat. The unused ordinal cannot invent a key.
    assert.deepEqual(read({ ...placement, iterations: [0, 2] }), ["aisle", "first", "tier", "bin"]);
  }
});
