import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameRenderMaterialRecord } from "./sameRenderMaterialRecord";

describe("sameRenderMaterialRecord", (): void => {
  test("ignores member order at every depth", (): void => {
    assert.equal(
      sameRenderMaterialRecord({ a: 1, b: { x: "s", y: true } }, { b: { y: true, x: "s" }, a: 1 }),
      true,
    );
  });

  test("treats an undefined member as absent, as JSON drops it", (): void => {
    assert.equal(sameRenderMaterialRecord({ a: undefined, b: 2 }, { b: 2 }), true);
    assert.equal(sameRenderMaterialRecord({ b: 2 }, { b: 2, c: undefined }), true);
  });

  test("separates a changed value, a missing member and an extra member", (): void => {
    assert.equal(sameRenderMaterialRecord({ a: 1 }, { a: 2 }), false);
    assert.equal(sameRenderMaterialRecord({ a: 1, b: 2 }, { a: 1 }), false);
    assert.equal(sameRenderMaterialRecord({ a: 1 }, { a: 1, b: 2 }), false);
    assert.equal(sameRenderMaterialRecord({ a: { x: 1 } }, { a: { x: 1, y: 0 } }), false);
  });

  test("compares primitives and null by identity", (): void => {
    assert.equal(sameRenderMaterialRecord(null, null), true);
    assert.equal(sameRenderMaterialRecord(null, {}), false);
    assert.equal(sameRenderMaterialRecord("rough", "rough"), true);
    assert.equal(sameRenderMaterialRecord(0, -0), true);
    assert.equal(sameRenderMaterialRecord(1, "1"), false);
  });
});
