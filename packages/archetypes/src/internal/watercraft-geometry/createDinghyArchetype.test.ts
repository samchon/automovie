import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDinghyArchetype } from "./createDinghyArchetype";

describe("createDinghyArchetype", (): void => {
  test("builds the fixed 3.64 by 1.42 m hull whatever the seed", (): void => {
    for (const seed of [undefined, 2]) {
      const dinghy = createDinghyArchetype({}, seed);
      assert.equal(dinghy.dimensions.length, 3.64);
      assert.equal(dinghy.dimensions.beam, 1.42);
    }
  });

  test("hangs the rudder at the transom of the drawn length", (): void => {
    const rudder: IAutoMovieAffordance = createDinghyArchetype().affordance("rudder");
    assert.ok(Math.abs(rudder.frame.translation.z + 1.82) < 1e-12);
  });
});
