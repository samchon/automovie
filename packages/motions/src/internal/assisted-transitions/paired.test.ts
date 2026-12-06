import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_CARRIED_COUPLING_OPEN } from "./HUMAN_CARRIED_COUPLING_OPEN";
import { paired } from "./paired";

test("hands the second helper the other side of a two-sided carry", () => {
  assert.equal(paired("supported", "ben", "with"), "supportedLeft");
  assert.equal(paired("twoHandSeat", "ben", "beside"), "twoHandSeatRight");
  assert.equal(paired("fourHandSeat", "ben", "with"), "fourHandSeatRight");
});

test("refuses a second helper on a one-sided carry, offering the open carries", () => {
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => paired("supportedLeft", "ben", "beside"));
  assert.equal(refusal?.axis, "beside");
  assert.equal(refusal?.value, "ben");
  assert.deepEqual(refusal?.feasible, { kind: "alternatives", values: [...HUMAN_CARRIED_COUPLING_OPEN] });
});
