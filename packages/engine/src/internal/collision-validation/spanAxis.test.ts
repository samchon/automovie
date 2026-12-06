import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { samplePoint } from "./samplePoint";
import { spanAxis } from "./spanAxis";

const at = (x: number) => samplePoint({ x, y: 0, z: 0 }, { x, y: 0, z: 0 }, 0);

describe("spanAxis", (): void => {
  test("encloses all four endpoint bounds on one axis", (): void => {
    assert.deepEqual(spanAxis([at(3), at(-1)], [at(7), at(2)], "x"), { low: -1, high: 7 });
    assert.deepEqual(spanAxis([at(3), at(-1)], [at(7), at(2)], "y"), { low: 0, high: 0 });
  });
});
