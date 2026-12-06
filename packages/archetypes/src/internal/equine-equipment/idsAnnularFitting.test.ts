import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { idsAnnularFitting } from "./idsAnnularFitting";

import { ANNULAR_FITTING_SEGMENTS } from "./ANNULAR_FITTING_SEGMENTS";

describe("idsAnnularFitting", (): void => {
  test("names the fitting's first segment by its own ID and each other wall after it", (): void => {
    const ids: string[] = idsAnnularFitting("leftTerret");
    assert.equal(ids.length, ANNULAR_FITTING_SEGMENTS);
    assert.equal(ids[0], "leftTerret");
    assert.equal(ids[1], "leftTerret-wall-1");
    assert.equal(ids.at(-1), `leftTerret-wall-${ANNULAR_FITTING_SEGMENTS - 1}`);
    assert.equal(new Set(ids).size, ids.length);
  });
});
