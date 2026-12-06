import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { reviveXpbdSnapshotJsonValue } from "./reviveXpbdSnapshotJsonValue";
import { xpbdSnapshotNegativeZero } from "./xpbdSnapshotNegativeZero";

describe("reviveXpbdSnapshotJsonValue", () => {
  test("reads the marker back as negative zero", () => {
    assert.ok(Object.is(reviveXpbdSnapshotJsonValue("x", xpbdSnapshotNegativeZero), -0));
  });

  test("keeps every other value", () => {
    assert.ok(Object.is(reviveXpbdSnapshotJsonValue("x", 0), 0));
    assert.equal(reviveXpbdSnapshotJsonValue("x", "-0"), "-0");
    const object = { a: 1 };
    assert.equal(reviveXpbdSnapshotJsonValue("", object), object);
  });
});
