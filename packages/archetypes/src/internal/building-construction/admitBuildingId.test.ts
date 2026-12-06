import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitBuildingId } from "./admitBuildingId";

test("records each admitted segment in the level's name set", (): void => {
  const names: Set<string> = new Set();
  admitBuildingId("kitchen", names, "level");
  admitBuildingId("hall", names, "level");
  assert.deepEqual([...names], ["kitchen", "hall"]);
});

test("refuses a repeated name and keeps the set unchanged", (): void => {
  const names: Set<string> = new Set(["kitchen"]);
  assert.throws(() => admitBuildingId("kitchen", names, "level"), /^Error: level repeats name "kitchen"$/);
  assert.deepEqual([...names], ["kitchen"]);
});

test("refuses blank, slashed and relative path segments", (): void => {
  for (const id of ["", "  ", "a/b", ".", ".."]) {
    const names: Set<string> = new Set();
    assert.throws(() => admitBuildingId(id, names, "level.rooms"), /^Error: level\.rooms has invalid path segment/);
    assert.equal(names.size, 0);
  }
});
