import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertFluidSprayDomain } from "./assertFluidSprayDomain";

test("admits a state of the same domain", () => {
  assert.doesNotThrow(() => assertFluidSprayDomain("pond", "pond"));
});

test("refuses a state of another domain, naming both", () => {
  assert.throws(() => assertFluidSprayDomain("pond", "lake"), {
    message: 'fluid domain "pond" cannot sample spray from a state of "lake"',
  });
});
