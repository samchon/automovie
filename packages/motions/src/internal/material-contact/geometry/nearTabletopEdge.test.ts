import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nearTabletopEdge } from "./nearTabletopEdge";

test("joins two points within the site tolerance, inclusive, and no farther", () => {
  const a = { x: 1, y: 0.75, z: 0 };
  assert.equal(nearTabletopEdge(a, { ...a, x: 1 + AutoMovieEngineFilmTolerance.SITE / 2 }), true);
  assert.equal(nearTabletopEdge(a, { ...a, z: AutoMovieEngineFilmTolerance.SITE * 1.01 }), false);
});
