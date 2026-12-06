import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HEX_COLOR_PATTERN } from "./HEX_COLOR_PATTERN";

describe("HEX_COLOR_PATTERN", (): void => {
  test("matches # and six hex digits in either case", (): void => {
    for (const label of ["#000000", "#FFFFFF", "#a1B2c3"]) assert.ok(HEX_COLOR_PATTERN.test(label), label);
  });

  test("refuses short, long, alpha-carrying, unprefixed and non-hex labels", (): void => {
    for (const label of ["#fff", "#1234567", "#11223344", "112233", "#11223g", " #112233", "#112233\n"])
      assert.equal(HEX_COLOR_PATTERN.test(label), false, `label ${label.length}`);
  });
});
