import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { middle } from "./middle";

const at = (x: number, y: number, z: number) => ({ worldPosition: { x, y, z } }) as IAutoMovieResolvedBone;

test("reads the midpoint of the two joints' z and ignores x and y", () => {
  assert.equal(middle(at(0, 0, 0.2), at(5, -3, 0.6)), 0.4);
  assert.equal(middle(at(1, 2, -0.5), at(-1, 7, 0.5)), 0);
});
