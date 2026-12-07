import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { maskedAnything } from "./maskedAnything";

describe("maskedAnything", (): void => {
  test("is false only when no bone, root or expression was masked", (): void => {
    assert.equal(maskedAnything({ bones: [], root: false, expression: false }), false);
    assert.equal(maskedAnything({ bones: ["head"], root: false, expression: false }), true);
    assert.equal(maskedAnything({ bones: [], root: true, expression: false }), true);
    assert.equal(maskedAnything({ bones: [], root: false, expression: true }), true);
  });
});
