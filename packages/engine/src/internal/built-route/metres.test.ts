import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { metres } from "./metres";

test("rounds to the millimetre and prints no trailing zeros", () => {
  assert.equal(metres(1.23456), "1.235");
  assert.equal(metres(0.5), "0.5");
  assert.equal(metres(2), "2");
  assert.equal(metres(-1.2344), "-1.234");
});
