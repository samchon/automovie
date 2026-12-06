import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cubicPhysicalDisturbanceForm } from "./cubicPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";

describe("cubicPhysicalDisturbanceForm", () => {
  const from = { position: { x: 0.1, z: -0.2 }, velocity: { x: 0.5, z: 0 } };
  const to = { position: { x: 0.4, z: 0.1 }, velocity: { x: 0, z: -0.3 } };

  test("joins both states with one Hermite cubic, then holds the final position", () => {
    const [cubic, hold, ...rest] = cubicPhysicalDisturbanceForm(1, 0.5, from, to);
    assert.equal(rest.length, 0);
    assert.equal(cubic!.kind, "poly");
    const value = preparePhysicalDisturbanceFormValue(cubic!, 3);
    const start = value(1);
    const end = value(1.5);
    for (const [a, b] of [
      [start.position, from.position],
      [start.velocity, from.velocity],
      [end.position, to.position],
      [end.velocity, to.velocity],
    ] as const) {
      assert.ok(Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.z - b.z) < 1e-12);
    }
    assert.deepEqual(hold, { kind: "exp", start: 1.5, q: to.position, r: { x: 0, z: 0 } });
  });

  test("holds the final position at once without a duration", () => {
    assert.deepEqual(cubicPhysicalDisturbanceForm(1, 0, from, to), [
      { kind: "exp", start: 1, q: to.position, r: { x: 0, z: 0 } },
    ]);
  });
});
