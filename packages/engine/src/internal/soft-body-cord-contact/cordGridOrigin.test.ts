import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cordGridOrigin } from "./cordGridOrigin";

test("keeps the world origin while every cell index stays exact", () => {
  assert.equal(cordGridOrigin(1000, 0.5, 40), 0);
  assert.equal(cordGridOrigin(-1e9, 1, 1000), 0);
});

test("moves the origin to the first particle near the precision limit", () => {
  // |at / width| + segments + 4 reaches 2^51.
  assert.equal(cordGridOrigin(2 ** 51, 1, 0), 2 ** 51);
  assert.equal(cordGridOrigin(-(2 ** 60), 2, 8), -(2 ** 60));
  assert.equal(cordGridOrigin(2 ** 51 - 4, 1, 0), 2 ** 51 - 4);
  assert.equal(cordGridOrigin(2 ** 51 - 5, 1, 0), 0);
});
