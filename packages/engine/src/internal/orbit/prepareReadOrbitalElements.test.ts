import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionOrbit } from "../../motion/AutoMovieEngineMotionOrbit";
import { prepareKeplerOrbit } from "./prepareKeplerOrbit";
import { prepareReadOrbitalElements } from "./prepareReadOrbitalElements";

describe("prepareReadOrbitalElements", () => {
  it("recovers the shape and world orientation of inclined elliptical and hyperbolic states", () => {
    const examples: AutoMovieEngineMotionOrbit.IElements[] = [
      { semiMajor: RADIUS, eccentricity: 0.3, inclination: 40, node: 120, periapsis: 75, anomaly: 200 },
      { semiMajor: -1e7, eccentricity: 1.5, inclination: 10, node: 0, periapsis: 0, anomaly: -60 },
    ];
    const read = prepareReadOrbitalElements(MU);
    for (const want of examples) {
      const orbit = prepareKeplerOrbit({ elements: want, epoch: 0, mu: MU });
      assert.ok(orbit.success);
      const state = orbit.value.at(321);
      const result = read({ position: state.transform.position, velocity: state.velocity });
      assert.ok(result.success);
      assert.ok(Math.abs(result.value.semiMajor - want.semiMajor) < 1e-6 * Math.abs(want.semiMajor));
      assert.ok(Math.abs(result.value.eccentricity - want.eccentricity) < 1e-9);
      assert.ok(Math.abs(result.value.inclination - want.inclination) < 1e-9);
      assert.ok(Math.abs(result.value.node - want.node) < 1e-9);
      assert.ok(Math.abs(result.value.periapsis - want.periapsis) < 1e-6);
    }
  });

  it("measures the retrograde equatorial circular phase in the direction of travel", () => {
    const result = prepareReadOrbitalElements(MU)({
      position: { x: RADIUS, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: Math.sqrt(MU / RADIUS) },
    });
    assert.ok(result.success);
    assert.equal(result.value.node, 0);
    assert.ok(Math.abs(result.value.anomaly + 90) < 1e-9);
  });

  it("refuses the independently computed parabolic escape speed on velocity", () => {
    const result = prepareReadOrbitalElements(MU)({
      position: { x: 0, y: 0, z: RADIUS },
      velocity: { x: Math.sqrt((2 * MU) / RADIUS), y: 0, z: 0 },
    });
    assert.ok(!result.success);
    assert.equal(result.type, "parabolic");
    assert.equal(result.axis, "velocity");
  });
});

const MU = 3.986004418e14;
const RADIUS = 6.778e6;
