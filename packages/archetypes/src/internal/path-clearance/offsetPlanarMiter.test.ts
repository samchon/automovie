import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { offsetPlanarMiter } from "./offsetPlanarMiter";

test("keeps the same signed normal offset on both lines at an oblique corner", (): void => {
  const corner: IAutoMovieProfilePoint = { x: 5, y: -7 };
  const before: IAutoMovieProfilePoint = { x: 1, y: 0 };
  const after: IAutoMovieProfilePoint = { x: 3 / 5, y: 4 / 5 };
  // At x shift 2, the second line reads (3/5)*2 + (4/5)*1 = 2.
  assert.deepEqual(offsetPlanarMiter(corner, before, after, 2), { x: 7, y: -6 });
  assert.deepEqual(offsetPlanarMiter(corner, after, before, -2), { x: 3, y: -8 });
  assert.deepEqual(offsetPlanarMiter(corner, before, before, 2), { x: 7, y: -7 });
  assert.deepEqual(corner, { x: 5, y: -7 });
});
