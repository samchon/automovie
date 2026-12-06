import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { PINNED_ELASTICA_HIGHEST } from "./PINNED_ELASTICA_HIGHEST";
import { pinnedElasticaChord } from "./pinnedElasticaChord";
import { preparePinnedElasticaParameter } from "./preparePinnedElasticaParameter";

describe("preparePinnedElasticaParameter", () => {
  const parameter = preparePinnedElasticaParameter();

  test("inverts the chord's share of the arc", () => {
    for (const m of [0.05, 0.5, 0.9, 0.999])
      assert.ok(Math.abs(parameter(pinnedElasticaChord(m)) - m) <= 1e-10, `m ${m}`);
  });

  test("returns the straight rod for a share of one or more", () => {
    assert.equal(parameter(1), 0);
    assert.equal(parameter(1.2), 0);
  });

  test("refuses a share no shape below the highest parameter reaches", () => {
    assert.throws(() => parameter(pinnedElasticaChord(PINNED_ELASTICA_HIGHEST)));
    assert.throws(() => parameter(-1));
  });
});
