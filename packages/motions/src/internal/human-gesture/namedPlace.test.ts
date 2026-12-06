import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { STOP_PLACE } from "./STOP_PLACE";
import { WAVE_PLACE } from "./WAVE_PLACE";
import { namedPlace } from "./namedPlace";

describe("namedPlace", () => {
  test("varies only the wave and the stop palm, each on its own place", () => {
    assert.equal(namedPlace("wave"), WAVE_PLACE);
    assert.equal(namedPlace("stopPalm"), STOP_PLACE);
    for (const kind of ["point", "clap", "nod", "beckon"] as const)
      assert.equal(namedPlace(kind), undefined);
  });
});
