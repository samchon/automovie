import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitPassageEndpoint } from "./admitPassageEndpoint";

test("keeps a bare anchor path", (): void => {
  assert.equal(admitPassageEndpoint("plaza/east"), "plaza/east");
});

test("reduces a tagged plain anchor to its bare path", (): void => {
  assert.equal(admitPassageEndpoint({ type: "anchor", anchor: "plaza/east" }), "plaza/east");
});

test("keeps an opening endpoint, tagged or not", (): void => {
  assert.deepEqual(admitPassageEndpoint({ opening: "hall/door" }), { opening: "hall/door" });
  assert.deepEqual(admitPassageEndpoint({ type: "opening", opening: "hall/door" }), {
    type: "opening",
    opening: "hall/door",
  });
});
