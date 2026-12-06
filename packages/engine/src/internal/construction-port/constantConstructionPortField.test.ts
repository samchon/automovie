import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constantConstructionPortField } from "./constantConstructionPortField";

describe("constantConstructionPortField", () => {
  const field = constantConstructionPortField(3);

  test("reads the value with zero derivatives at every clock", () => {
    assert.deepEqual(field.at(0), [3, 0, 0]);
    assert.deepEqual(field.at(1.5), [3, 0, 0]);
  });

  test("bounds the value with flat end slopes", () => {
    assert.deepEqual(field.bounds, [3, 3]);
    assert.deepEqual(field.slopes, [0, 0]);
  });

  test("reads the value as the range of any interval", () => {
    assert.deepEqual(field.range(0, 2), [3, 3]);
  });
});
