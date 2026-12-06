import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { findIllinoisRoot } from "./findIllinoisRoot";

describe("findIllinoisRoot", () => {
  test("returns the bracketed root, or null where the ends share a sign", () => {
    const root: number | null = findIllinoisRoot(
      (x: number): number => x * x - 2,
      0,
      2,
      1e-14,
      100,
    );
    assert.ok(root !== null && Math.abs(root - Math.SQRT2) <= 1e-12, `${root}`);
    assert.equal(
      findIllinoisRoot((x: number): number => x * x + 1, -1, 1, 1e-12, 10),
      null,
    );
  });
});
