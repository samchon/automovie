import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { countDefined } from "./countDefined";

describe("countDefined", (): void => {
  test("counts the defined entries of a sparse bone table", (): void => {
    assert.equal(countDefined([]), 0);
    assert.equal(countDefined([{}, undefined, {}, undefined]), 2);
    // eslint-disable-next-line no-sparse-arrays
    assert.equal(countDefined([, {}, ,]), 1);
  });
});
