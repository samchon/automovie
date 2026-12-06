import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftWearableRecords } from "./prepareSoftWearableRecords";

interface IEntry {
  id: string;
  value: number;
}

const bind = prepareSoftWearableRecords<IEntry>(
  ["door", "lamp"],
  "node",
  (entry: IEntry): string => entry.id,
);

test("places each named entry at its subject's place and drops others", () => {
  const lamp: IEntry = { id: "lamp", value: 1 };
  const slots = bind([{ id: "chair", value: 0 }, lamp], 0);
  assert.equal(slots.length, 2);
  assert.equal(slots[0], undefined);
  assert.equal(slots[1], lamp);
});

test("refuses a frame that names one subject twice, listed or not", () => {
  assert.throws(
    () => bind([{ id: "door", value: 0 }, { id: "door", value: 1 }], 3),
    { message: "wearable soft frame[3] node ids must be unique" },
  );
  assert.throws(
    () => bind([{ id: "chair", value: 0 }, { id: "chair", value: 1 }], 4),
    { message: "wearable soft frame[4] node ids must be unique" },
  );
});
