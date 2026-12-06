import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFoot } from "./prepareFoot";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const carrier = (t: number) => ({ translation: { x: 0, y: 0, z: t }, rotation: identity, scale: { x: 1, y: 1, z: 1 } });
const level = { height: (): number => 0 };

describe("prepareFoot", () => {
  test("refuses an unbounded or negative foothold radius and a spacing under the film refinement", () => {
    const base = { carrier, mount: { x: 0, y: 0, z: 0 }, lift: 0, start: 0, end: 1 };
    const r1 = prepareFoot({ ...base, foothold: { sole: [], radius: Infinity } } as never, level, []);
    assert.equal(r1.success === false && r1.reason, "the foothold radius Infinity m must be bounded and nonnegative");
    const r2 = prepareFoot({ ...base, foothold: { sole: [], radius: 1, spacing: 0 } } as never, level, []);
    assert.ok(r2.success === false && r2.reason.startsWith("the foothold spacing 0 m must be at least"));
  });
  test("plants each window once and clamps reads to the planned window", () => {
    const planned = prepareFoot({ carrier, mount: { x: 0, y: 0, z: 0 }, lift: 0, start: 0, end: 3 } as never, level, [
      { index: 0, start: 0, end: 1 }, { index: 1, start: 2, end: 3 },
    ]);
    assert.ok(planned.success);
    if (!planned.success) return;
    assert.deepEqual(planned.value.stances.map((s) => s.position.z), [0.5, 2.5]);
    assert.deepEqual(planned.value.sample(-5), planned.value.sample(0));
    assert.deepEqual(planned.value.sample(99), planned.value.sample(3));
  });
});
