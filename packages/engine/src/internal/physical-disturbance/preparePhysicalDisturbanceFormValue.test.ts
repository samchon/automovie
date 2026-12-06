import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";

describe("preparePhysicalDisturbanceFormValue", () => {
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;

  test("grows an exponential piece's term by e to the omega u", () => {
    const value = preparePhysicalDisturbanceFormValue(
      { kind: "exp", start: 1, q: { x: 1, z: 2 }, r: { x: 0.5, z: 0 } },
      2,
    );
    const out = value(1 + Math.LN2 / 2);
    assert.ok(near(out.position.x, 2) && near(out.position.z, 2));
    assert.ok(near(out.velocity.x, 2) && near(out.velocity.z, 0));
    assert.deepEqual(value(1), { position: { x: 1.5, z: 2 }, velocity: { x: 1, z: 0 } });
  });

  test("evaluates a cubic piece and its derivative from its start", () => {
    const value = preparePhysicalDisturbanceFormValue(
      {
        kind: "poly",
        start: 2,
        a: [
          { x: 1, z: -1 },
          { x: 2, z: 0 },
          { x: 3, z: 0 },
          { x: 4, z: 1 },
        ],
      },
      3,
    );
    assert.deepEqual(value(3), { position: { x: 10, z: 0 }, velocity: { x: 20, z: 3 } });
    assert.deepEqual(value(2), { position: { x: 1, z: -1 }, velocity: { x: 2, z: 0 } });
  });
});
