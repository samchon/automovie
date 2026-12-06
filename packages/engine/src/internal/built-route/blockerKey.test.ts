import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blockerKey } from "./blockerKey";

test("keys each blocker by its type and identity, not its measures", () => {
  assert.equal(
    blockerKey({ type: "narrow-connector", connector: "c", width: 0.4 }),
    blockerKey({ type: "narrow-connector", connector: "c", width: 0.6 }),
  );
  assert.equal(blockerKey({ type: "closed-connector", connector: "c", availableFrom: 3 }), "closed-connector\u0000c");
  assert.equal(blockerKey({ type: "landing-off-floor", connector: "c", space: "s" }), "landing-off-floor\u0000c\u0000s");
  assert.equal(blockerKey({ type: "floor-split", space: "s" }), "floor-split\u0000s");
  assert.equal(
    blockerKey({ type: "opening-without-connector", opening: "o", from: "a", to: "b" }),
    blockerKey({ type: "opening-without-connector", opening: "o", from: "b", to: "a" }),
  );
});

test("the separator keeps ids that share a prefix apart", () => {
  assert.notEqual(
    blockerKey({ type: "landing-off-floor", connector: "ab", space: "c" }),
    blockerKey({ type: "landing-off-floor", connector: "a", space: "bc" }),
  );
});
