import type { IAutoMoviePhysicalHandoff } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hasPhysicalHandoff } from "./hasPhysicalHandoff";

describe("hasPhysicalHandoff", () => {
  const handoff = {} as IAutoMoviePhysicalHandoff;

  test("finds any declared handoff", () => {
    assert.equal(hasPhysicalHandoff([undefined, handoff]), true);
  });

  test("finds none in absent, empty or unset transitions", () => {
    assert.equal(hasPhysicalHandoff(undefined), false);
    assert.equal(hasPhysicalHandoff([]), false);
    assert.equal(hasPhysicalHandoff([undefined, undefined]), false);
  });
});
