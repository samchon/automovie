import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFormCenter } from "./preparePhysicalDisturbanceFormCenter";

describe("preparePhysicalDisturbanceFormCenter", () => {
  const omega: number = 3;
  const piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece = {
    start: 0.5,
    end: 1.5,
    phase: "after",
    saturated: false,
    form: { kind: "exp", start: 0.5, q: { x: 0.1, z: 0.2 }, r: { x: 0.05, z: -0.02 } },
    errors: [{ b: { x: 0.03, z: 0.01 }, rate: 5 }],
    c0: { x: -0.2, z: 0.4 },
  };
  const center = preparePhysicalDisturbanceFormCenter(piece, omega);

  test("starts at the piece's centre", () => {
    const at = center(0.5);
    assert.ok(Math.abs(at.x + 0.2) < 1e-12 && Math.abs(at.z - 0.4) < 1e-12);
  });

  test("follows the capture point, errors included: c + c' / omega = xi", () => {
    const h: number = 1e-5;
    for (const t of [0.6, 1, 1.4]) {
      const u: number = t - 0.5;
      const xi = {
        x: 0.1 + 0.05 * Math.exp(omega * u) + 0.03 * Math.exp(-5 * u),
        z: 0.2 - 0.02 * Math.exp(omega * u) + 0.01 * Math.exp(-5 * u),
      };
      const at = center(t);
      const ahead = center(t + h);
      const behind = center(t - h);
      assert.ok(Math.abs(at.x + (ahead.x - behind.x) / (2 * h) / omega - xi.x) < 1e-6);
      assert.ok(Math.abs(at.z + (ahead.z - behind.z) / (2 * h) / omega - xi.z) < 1e-6);
    }
  });
});
