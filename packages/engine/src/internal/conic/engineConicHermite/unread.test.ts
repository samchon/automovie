import type { IAutoMovieConicHermite } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { unread } from "./unread";

test("names the end's span and the unread angle", (): void => {
  const patch = { angle: 0.25 } as IAutoMovieConicHermite.IPatch;
  assert.equal(unread(patch, 1).message, "G2 conic end spanning 0.25 rad has no admitted ray at angle 1");
});
