import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { radicalInverse2 } from "./radicalInverse2";

// Van der Corput base-2 sequence: mirror the index's binary digits about the point.
describe("radicalInverse2", (): void => {
  test("mirrors the binary digits of the index", (): void => {
    const expected: number[] = [0, 0.5, 0.25, 0.75, 0.125, 0.625, 0.375, 0.875];
    expected.forEach((value: number, index: number): void => assert.equal(radicalInverse2(index), value));
  });

  test("keeps every value in [0, 1) for a full 32-bit index", (): void => {
    const value: number = radicalInverse2(0xffffffff);
    assert.equal(value, 1 - 2 ** -32);
  });
});
