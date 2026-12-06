import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitMotionSpeedSpans } from "./admitMotionSpeedSpans";

function refused(bounds: Parameters<typeof admitMotionSpeedSpans>[0]): [string, number] | null {
  const result = admitMotionSpeedSpans(bounds);
  return result.success ? null : [result.axis, result.value];
}

describe("admitMotionSpeedSpans", () => {
  test("covers adjacent spans from the first start to the last end", () => {
    const result = admitMotionSpeedSpans([
      { start: 0.5, end: 1, speed: 2 },
      { start: 1, end: 3, speed: 0 },
    ]);
    assert.deepEqual(result, { success: true, value: { start: 0.5, end: 3 } });
  });

  test("refuses no spans, a gap or overlap, and a negative start", () => {
    assert.deepEqual(refused([]), ["bounds.length", 0]);
    assert.deepEqual(refused([{ start: 0, end: 1, speed: 1 }, { start: 1.5, end: 2, speed: 1 }]), ["bounds[1].start", 1.5]);
    assert.deepEqual(refused([{ start: 0, end: 1, speed: 1 }, { start: 0.5, end: 2, speed: 1 }]), ["bounds[1].start", 0.5]);
    assert.deepEqual(refused([{ start: -1, end: 1, speed: 1 }]), ["bounds[0].start", -1]);
  });

  test("refuses an empty or unbounded span and a negative or unbounded speed", () => {
    assert.deepEqual(refused([{ start: 1, end: 1, speed: 1 }]), ["bounds[0].end", 1]);
    assert.deepEqual(refused([{ start: 0, end: Infinity, speed: 1 }]), ["bounds[0].end", Infinity]);
    assert.deepEqual(refused([{ start: 0, end: 1, speed: -0.5 }]), ["bounds[0].speed", -0.5]);
    assert.deepEqual(refused([{ start: 0, end: 1, speed: Infinity }]), ["bounds[0].speed", Infinity]);
  });

  test("reports the first failing field of the first failing span", () => {
    assert.deepEqual(refused([{ start: 0, end: 0, speed: -1 }, { start: 3, end: 2, speed: 1 }]), ["bounds[0].end", 0]);
  });
});
