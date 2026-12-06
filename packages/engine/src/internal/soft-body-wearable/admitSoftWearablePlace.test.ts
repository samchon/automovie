import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitSoftWearablePlace } from "./admitSoftWearablePlace";

test("appends a new name and reads a listed name's place", () => {
  const names: string[] = ["hero"];
  assert.equal(admitSoftWearablePlace(names, "prop"), 1);
  assert.equal(admitSoftWearablePlace(names, "hero"), 0);
  assert.equal(admitSoftWearablePlace(names, "prop"), 1);
  assert.deepEqual(names, ["hero", "prop"]);
});
