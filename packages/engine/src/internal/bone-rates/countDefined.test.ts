import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { countDefined } from "./countDefined";

describe("countDefined", (): void => {
  test("counts the defined entries of a sparse bone table", (): void => {
    assert.equal(countDefined([]), 0);
    assert.equal(countDefined([{}, undefined, {}, undefined]), 2);
    // eslint-disable-next-line no-sparse-arrays
    assert.equal(countDefined([, {}, ,]), 1);
  });
});
