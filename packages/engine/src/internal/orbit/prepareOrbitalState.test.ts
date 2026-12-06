import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareOrbitalPerifocal } from "./prepareOrbitalPerifocal";
import { prepareOrbitalState } from "./prepareOrbitalState";

describe("prepareOrbitalState", () => {
  const mu: number = 4e14;
  const p: number = 8e6;
  const ecc: number = 0.25;
  const state = prepareOrbitalState(mu, p, ecc, prepareOrbitalPerifocal(0.4, 1, 2));
  const length = (v: { x: number; y: number; z: number }): number => Math.hypot(v.x, v.y, v.z);

  test("lays the conic r = p / (1 + e cos ν)", () => {
    for (const nu of [0, 1, Math.PI, -2])
      assert.ok(nclose(length(state(nu).position), p / (1 + ecc * Math.cos(nu)), 1e-6));
  });

  test("keeps vis-viva and |r × v| = sqrt(μ p)", () => {
    const a: number = p / (1 - ecc * ecc);
    for (const nu of [0.3, 2.5]) {
      const { position: r, velocity: v } = state(nu);
      assert.ok(nclose(length(v) ** 2, mu * (2 / length(r) - 1 / a), 1e-3));
      const h: number = length({ x: r.y * v.z - r.z * v.y, y: r.z * v.x - r.x * v.z, z: r.x * v.y - r.y * v.x });
      assert.ok(nclose(h / Math.sqrt(mu * p), 1, 1e-14));
    }
  });
});
