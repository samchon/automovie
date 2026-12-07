import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";

import { near } from "./near";

test("seeks near a seed's branch and swivel at the swivel resolution", () => {
  assert.deepEqual(near({ branch: 1, swivel: 0.4 } as never), {
    branch: 1,
    swivel: 0.4,
    tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
  });
});

test("seeks nowhere without a seed", () => {
  assert.equal(near(null), undefined);
  assert.equal(near(undefined), undefined);
});
