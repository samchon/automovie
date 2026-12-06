import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitNoiseCoordinate } from "./admitNoiseCoordinate";

describe("admitNoiseCoordinate", () => {
  test("admits a finest coordinate up to the bound on either side", () => {
    assert.doesNotThrow(() => admitNoiseCoordinate("x", 256, 4, 1024));
    assert.doesNotThrow(() => admitNoiseCoordinate("x", -256, 4, 1024));
  });

  test("refuses one past the bound, naming the coordinate and its cells", () => {
    assert.throws(() => admitNoiseCoordinate("z", 256.5, 4, 1024), /z = 256\.5 reaches 1026 lattice cells/);
  });
});
