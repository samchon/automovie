import type { IAutoMovieDesignStamp } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sameStamp } from "./sameStamp";

void test("compares revision, variant, phase and configuration", (): void => {
  const stamp = { revision: "r1", variant: null, phase: "survey", configuration: null } as unknown as IAutoMovieDesignStamp;
  assert.equal(sameStamp(stamp, { ...stamp }), true);
  for (const field of ["revision", "variant", "phase", "configuration"] as const)
    assert.equal(sameStamp(stamp, { ...stamp, [field]: "other" }), false, field);
});
