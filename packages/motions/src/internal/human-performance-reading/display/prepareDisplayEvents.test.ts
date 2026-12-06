import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { PlacedContact } from "./PlacedContact";
import { prepareDisplayEvents } from "./prepareDisplayEvents";

test("orders simultaneous handoffs and retains both halves of a point contact", () => {
  const boundaries = prepareDisplayEvents([
    window(19, 1, 3),
    window(17, 1, 1),
    window(5, 0, 1),
  ]);
  assert.deepEqual(boundaries, [
    { type: "start", time: 0, id: 5, order: 0 },
    { type: "end", time: 1, id: 5, order: 1 },
    { type: "start", time: 1, id: 17, order: 2 },
    { type: "end", time: 1, id: 17, order: 3 },
    { type: "start", time: 1, id: 19, order: 4 },
    { type: "end", time: 3, id: 19, order: 5 },
  ]);
});

function window(id: number, start: number, end: number): PlacedContact {
  return {
    id,
    start,
    end,
    subject: "actor",
    occurrence: 0,
    index: id,
    contact: { part: "leftFoot", kind: "plant", start: 0, end: 1, support: { kind: "ground" } },
  };
}
