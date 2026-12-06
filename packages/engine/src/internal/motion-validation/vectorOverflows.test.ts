import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vectorOverflows } from "./vectorOverflows";

describe("vectorOverflows", (): void => {
  test("any infinite component overflows, of either sign", (): void => {
    assert.equal(vectorOverflows({ x: Infinity, y: 0, z: 0 }), true);
    assert.equal(vectorOverflows({ x: 0, y: -Infinity, z: 0 }), true);
    assert.equal(vectorOverflows({ x: 0, y: 0, z: Infinity }), true);
  });

  test("the largest finite binary64 does not", (): void => {
    assert.equal(
      vectorOverflows({ x: Number.MAX_VALUE, y: -Number.MAX_VALUE, z: 0 }),
      false,
    );
  });
});
