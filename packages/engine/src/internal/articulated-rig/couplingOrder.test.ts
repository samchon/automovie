import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { couplingOrder } from "./couplingOrder";

const revolute = (bone: string, leader: string | null) => ({
  bone,
  joint: {
    type: "revolute" as const,
    axis: { x: 1, y: 0, z: 0 },
    limit: null,
    coupling: leader === null ? null : { leader, multiplier: 1, offset: 0 },
    interlock: null,
  },
});
const places = (bones: { bone: string }[]): Map<string, number> => new Map(bones.map((b, i) => [b.bone, i]));

describe("couplingOrder", (): void => {
  test("resolves each leader before its follower", (): void => {
    const ordered = [revolute("a", "b"), revolute("b", null), { bone: "c", joint: { type: "fixed" as const } }];
    assert.deepEqual(couplingOrder(ordered as never, places(ordered)), { resolution: [1, 0], leaders: [1] });
  });

  test("refuses a coupling cycle", (): void => {
    const ordered = [revolute("a", "b"), revolute("b", "a")];
    assert.throws((): unknown => couplingOrder(ordered as never, places(ordered)), /coupling cycle at a/);
  });

  test("refuses a leader with no one-axis joint", (): void => {
    const ordered = [revolute("a", "z")];
    assert.throws((): unknown => couplingOrder(ordered as never, places(ordered)), /a follows z, no one-axis joint/);
  });
});
