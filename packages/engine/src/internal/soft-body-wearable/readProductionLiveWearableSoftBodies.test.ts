import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readProductionLiveWearableSoftBodies } from "./readProductionLiveWearableSoftBodies";

test("copies the authored order", () => {
  const selected: string[] = ["cape", "scarf"];
  const ordered: string[] = readProductionLiveWearableSoftBodies(selected);
  assert.deepEqual(ordered, ["cape", "scarf"]);
  assert.notEqual(ordered, selected);
});

test("refuses a repeated id", () => {
  assert.throws(
    () => readProductionLiveWearableSoftBodies(["cape", "scarf", "cape"]),
    { message: 'simulation.liveWearableSoftBodies repeats domain id "cape".' },
  );
});
