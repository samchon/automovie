import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { markRomOvershoot } from "./markRomOvershoot";

describe("markRomOvershoot", (): void => {
  test("marks only joints with a positive overshoot, at their points", (): void => {
    const marks = markRomOvershoot([
      { path: "actor/leftLowerArm", overshoot: 0, at: { x: 0, y: 0, z: 0 } },
      { path: "actor/rightLowerArm", overshoot: 2.5, at: { x: 1, y: 2, z: 3 } },
    ] as never);
    assert.equal(marks.length, 1);
    assert.equal(marks[0]!.path, "actor/rightLowerArm/rom");
    assert.equal(marks[0]!.kind, "rom");
    assert.equal(marks[0]!.flagged, true);
    assert.deepEqual(marks[0]!.shape, { type: "points", points: [1, 2, 3] });
  });

  test("refuses a negative overshoot, naming the joint", (): void => {
    assert.throws(
      (): unknown => markRomOvershoot([{ path: "actor/neck", overshoot: -1, at: { x: 0, y: 0, z: 0 } }] as never),
      /joint actor\/neck has the overshoot -1/,
    );
  });

  test("marks an infinite overshoot and refuses the least negative one", (): void => {
    const at = { x: 1, y: 2, z: 3 };
    const marks = markRomOvershoot([{ path: "limit", at, overshoot: Infinity }] as never);
    assert.deepEqual(marks[0], {
      path: "limit/rom",
      kind: "rom",
      label: "range overshoot",
      color: 0x556b2f,
      shape: { type: "points", points: [1, 2, 3] },
      flagged: true,
      anchor: null,
    });
    assert.throws((): unknown => markRomOvershoot([{ path: "bend", at, overshoot: -Number.MIN_VALUE }] as never), /joint bend/);
  });
});
