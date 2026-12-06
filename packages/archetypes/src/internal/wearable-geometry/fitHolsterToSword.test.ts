import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";
import { HOLSTER_WULFLUND_SOURCE } from "./HOLSTER_WULFLUND_SOURCE";
import { fitHolsterToSword } from "./fitHolsterToSword";

describe("fitHolsterToSword", (): void => {
  test("fits a read blade to a single-valued band of its length and width plus the maker's fit", (): void => {
    const fitted: AutoMovieArchetypeHolster.Fitted = fitHolsterToSword("Oakeshott XVIII", {
      bladeLength: 0.8,
      bladeWidth: 0.05,
    });
    const { length, width }: AutoMovieArchetypeHolster.Fitted = fitted;
    assert.ok(length !== undefined && width !== undefined);
    assert.ok(Math.abs(length.minimum - 0.815) < 1e-12);
    assert.equal(length.maximum, length.minimum);
    assert.ok(Math.abs(width.minimum - 0.07) < 1e-12);
    assert.equal(width.maximum, width.minimum);
    assert.equal(
      length.source,
      `${HOLSTER_WULFLUND_SOURCE}, on the Oakeshott XVIII's read 0.8 m blade`,
    );
    assert.equal(
      width.source,
      `${HOLSTER_WULFLUND_SOURCE}, on the Oakeshott XVIII's read 0.05 m blade width`,
    );
  });
});
