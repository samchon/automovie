import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { partName } from "./partName";

test("names the first part the base and every later one by its index among the parts", () => {
  assert.deepEqual([0, 1, 2, 10].map(partName), ["base", "parts[0]", "parts[1]", "parts[9]"]);
});
