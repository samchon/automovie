import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFormParticular } from "./preparePhysicalDisturbanceFormParticular";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";

describe("preparePhysicalDisturbanceFormParticular", () => {
  // The centre follows the capture point: c + c' / omega = xi.
  const omega: number = 3;
  const follows = (form: AutoMovieEnginePhysicalDisturbanceForm.IForm): void => {
    const c = preparePhysicalDisturbanceFormParticular(form, omega);
    const xi = preparePhysicalDisturbanceFormValue(form, omega);
    const h: number = 1e-5;
    for (const t of [form.start, form.start + 0.2, form.start + 0.7]) {
      const ahead = c(t + h);
      const behind = c(t - h);
      const at = c(t);
      const target = xi(t).position;
      assert.ok(Math.abs(at.x + (ahead.x - behind.x) / (2 * h) / omega - target.x) < 1e-6);
      assert.ok(Math.abs(at.z + (ahead.z - behind.z) / (2 * h) / omega - target.z) < 1e-6);
    }
  };

  test("follows an exponential capture point at half its growing term", () => {
    follows({ kind: "exp", start: 0.5, q: { x: 1, z: -0.5 }, r: { x: 0.2, z: 0.1 } });
    const c = preparePhysicalDisturbanceFormParticular(
      { kind: "exp", start: 0, q: { x: 1, z: 0 }, r: { x: 0.4, z: 0 } },
      omega,
    );
    assert.ok(Math.abs(c(0).x - 1.2) < 1e-12);
  });

  test("follows a cubic capture point", () => {
    follows({
      kind: "poly",
      start: 1,
      a: [
        { x: 0.1, z: 0 },
        { x: 0.4, z: -0.2 },
        { x: -0.3, z: 0.5 },
        { x: 0.2, z: 0.05 },
      ],
    });
  });
});
