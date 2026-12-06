import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { armourRecordDimensions } from "./armourRecordDimensions";

describe("armourRecordDimensions", (): void => {
  test("reads a museum record's centimetres as metres and its grams as kilograms", (): void => {
    const d: ReturnType<typeof armourRecordDimensions> =
      armourRecordDimensions(24.1, 28.6, 33.7, 2984);
    assert.ok(Math.abs((d.height ?? NaN) - 0.241) < 1e-12);
    assert.ok(Math.abs((d.width ?? NaN) - 0.286) < 1e-12);
    assert.ok(Math.abs((d.depth ?? NaN) - 0.337) < 1e-12);
    assert.ok(Math.abs((d.mass ?? NaN) - 2.984) < 1e-12);
  });
});
