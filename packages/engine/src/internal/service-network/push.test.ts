import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { push } from "./push";

test("opens a bucket on the first value and appends after", () => {
  const map: Map<string, string[]> = new Map();
  push(map, "k", "a");
  push(map, "j", "b");
  push(map, "k", "c");
  assert.deepEqual([...map], [["k", ["a", "c"]], ["j", ["b"]]]);
});
