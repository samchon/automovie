import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { refusal } from "./refusal";

test("refuses unreachable seat or back material as reach on its axis, with the axis's own reason and fix", () => {
  const seat = refusal("seat", "bench");
  const back = refusal("back", undefined);
  assert.equal(seat.kind, "reach");
  assert.equal(seat.value, "bench");
  assert.notEqual(seat.reason, back.reason);
  assert.notEqual(seat.fix, back.fix);
  assert.equal(back.axis, "back");
});

test("states a given detail as the reason", () => {
  assert.equal(refusal("back", "chair", "the backrest leans away").reason, "the backrest leans away");
});
