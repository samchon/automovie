import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { productionRuntimeModelId } from "./productionRuntimeModelId";

describe("productionRuntimeModelId", (): void => {
  test("namespaces a model under automovie:model", (): void => {
    assert.equal(productionRuntimeModelId("chair"), "automovie:model:chair");
    assert.equal(productionRuntimeModelId(""), "automovie:model:");
  });
});
