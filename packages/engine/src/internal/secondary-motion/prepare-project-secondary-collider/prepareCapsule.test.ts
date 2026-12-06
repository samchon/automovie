import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareCapsule } from "./prepareCapsule";

describe("prepareCapsule", () => {
  const base = { x: 0, y: 0, z: 0 };
  const project = prepareCapsule({ type: "capsule", from: { x: 0, y: -0.3, z: -0.2 }, to: { x: 0, y: -0.3, z: 0.2 }, radius: 0.4 });

  test("leaves a clear tip", () => {
    const tip = { x: 0, y: 0.5, z: 0 };
    assert.equal(project(0.05, base, 0.5, tip), tip);
  });

  test("turns a penetrating tip onto the inflated capsule surface along the length sphere", () => {
    const tip = project(0.05, base, 0.5, { x: 0.4, y: -0.3, z: 0 });
    assert.ok(nclose(Math.hypot(tip.x, tip.y, tip.z), 0.5, 1e-15));
    const axis: number = Math.hypot(tip.x, tip.y + 0.3);
    assert.ok(axis >= 0.45 && nclose(axis, 0.45, 1e-12));
    // Subtract the length sphere from the inflated cylinder: y = (0.45² − 0.3² − 0.5²)/0.6.
    assert.ok(nclose(tip.y, (0.45 ** 2 - 0.3 ** 2 - 0.5 ** 2) / 0.6, 1e-12));
    assert.ok(tip.x > 0 && tip.z === 0);
  });

  test("keeps the shallower of the tip and the escape point when no arc clears", () => {
    const deep = prepareCapsule({ type: "capsule", from: { x: 0, y: -0.1, z: 0 }, to: { x: 0, y: 0.1, z: 0 }, radius: 2 });
    const tip = { x: 0.5, y: 0, z: 0 };
    const result = deep(0, base, 0.5, tip);
    assert.ok(nclose(Math.hypot(result.x, result.y, result.z), 0.5, 1e-15));
  });
});
