import assert from "node:assert/strict";
import { test } from "vitest";

import { COMMON_MATERIALS } from "./COMMON_MATERIALS";
import { materialRecord } from "./materialRecord";

test("every common material sounds when it is struck", (): void => {
  assert.deepEqual(Object.values(COMMON_MATERIALS).filter(({ acoustic }) => acoustic === undefined), []);
});

test("a material is its own record, that of the model, a common one or a bare name", (): void => {
  const cork = { id: "cork", density: { value: 200, source: "data sheet" } };
  assert.equal(materialRecord(cork), cork);
  assert.equal(materialRecord("cork", { cork }), cork);
  assert.equal(materialRecord("wood"), COMMON_MATERIALS["wood"]);
  assert.deepEqual(materialRecord("cork"), { id: "cork" });
  assert.deepEqual(materialRecord("toString", { cork }), { id: "toString" });
});
