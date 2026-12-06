import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { distinct } from "./distinct";

test("drops consecutive repeats and keeps a later return", () => {
  const a = { x: 0, y: 0, z: 0 };
  const b = { x: 1, y: 0, z: 0 };
  assert.deepEqual(distinct([a, { ...a }, b, b, a]), [a, b, a]);
  assert.deepEqual(distinct([]), []);
});
