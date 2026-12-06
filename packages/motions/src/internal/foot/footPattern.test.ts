import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { footPattern } from "./footPattern";

const context = motionActionContext(motionHumanBody("m-average"), {});
const width: number = 2 * context.body.measure.shoulderHalfWidth;
const windows = [{ start: "a", end: "b" }, { start: "b", end: "c" }, { start: "c", end: "d" }] as never;

test("cycles the pattern over the windows, each step offset from its side's entry footprint by shoulder widths", () => {
  const { steps, lift } = footPattern(context, {
    lead: "right",
    pattern: [
      [true, 0.5, 1],
      [false, -0.25, 0],
    ],
    windows,
    clearance: 0.05,
  } as never);
  assert.equal(steps.length, 3);
  assert.deepEqual(steps.map((s) => s.side), ["right", "left", "right"]);
  const first = steps[0]!.target;
  assert.ok(first.type === "offset");
  assert.deepEqual(first.transform.position, { x: 0.5 * width, y: 0, z: width });
  assert.equal(lift, 0.05 * context.body.measure.stature);
});

test("mirrors the lateral offsets for a left lead", () => {
  const { steps } = footPattern(context, { lead: "left", pattern: [[true, 0.5, 0]], windows, clearance: 0 } as never);
  const target = steps[0]!.target;
  assert.ok(target.type === "offset" && target.transform.position.x === -0.5 * width);
});
