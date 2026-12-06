import type { IAutoMovieGait } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertUniqueActorGaits } from "./assertUniqueActorGaits";

function gait(name: string): IAutoMovieGait {
  return { name, period: 1, limbs: [] };
}

describe("assertUniqueActorGaits", (): void => {
  test("admits distinct names and an empty list", (): void => {
    assert.doesNotThrow((): void => assertUniqueActorGaits("ana", [gait("walk"), gait("run")]));
    assert.doesNotThrow((): void => assertUniqueActorGaits("ana", []));
  });

  test("names the actor and the first repeated gait", (): void => {
    assert.throws(
      (): void => assertUniqueActorGaits("ana", [gait("walk"), gait("run"), gait("run"), gait("walk")]),
      { message: "duplicate actor gait name ana.run" },
    );
  });
});
