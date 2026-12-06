import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { replaceXpbdSnapshotJsonValue } from "./replaceXpbdSnapshotJsonValue";
import { reviveXpbdSnapshotJsonValue } from "./reviveXpbdSnapshotJsonValue";
import { xpbdSnapshotNegativeZero } from "./xpbdSnapshotNegativeZero";

describe("replaceXpbdSnapshotJsonValue", () => {
  test("marks negative zero, which JSON would write as zero", () => {
    assert.equal(replaceXpbdSnapshotJsonValue("x", -0), xpbdSnapshotNegativeZero);
    assert.equal(replaceXpbdSnapshotJsonValue("x", 0), 0);
    assert.equal(replaceXpbdSnapshotJsonValue("x", "a"), "a");
  });

  test("lets a revived snapshot keep negative zero", () => {
    const text = JSON.stringify({ a: [-0, 0, 1] }, replaceXpbdSnapshotJsonValue);
    const read = JSON.parse(text, reviveXpbdSnapshotJsonValue) as { a: number[] };
    assert.ok(Object.is(read.a[0], -0));
    assert.ok(Object.is(read.a[1], 0));
  });
});
