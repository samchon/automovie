import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { arcQuadrupedBarrel } from "./arcQuadrupedBarrel";

describe("arcQuadrupedBarrel", (): void => {
  test("is the radius times the angle on a circle", (): void => {
    const section = { halfWidth: 0.4, halfDepth: 0.4 };
    // A constant integrand: only the 40 summed quadrature terms round.
    for (const angle of [0, 0.3, Math.PI / 2, Math.PI, 2 * Math.PI])
      assert.ok(Math.abs(arcQuadrupedBarrel(section, angle) - 0.4 * angle) < 1e-14);
  });

  test("measures a quarter of the 1 by 0.5 ellipse's perimeter, 4.844224110273838", (): void => {
    // The complete elliptic integral 4 a E(e), e² = 3/4, a = 1.
    const quarter: number = 4.844224110273838 / 4;
    assert.ok(Math.abs(arcQuadrupedBarrel({ halfWidth: 1, halfDepth: 0.5 }, Math.PI / 2) - quarter) < 1e-12);
    assert.ok(Math.abs(arcQuadrupedBarrel({ halfWidth: 0.5, halfDepth: 1 }, Math.PI / 2) - quarter) < 1e-12);
  });

  test("measures a flat section's half-width down to the flank", (): void => {
    // With no depth the point (a sin t, 0) runs straight out to a.
    assert.ok(Math.abs(arcQuadrupedBarrel({ halfWidth: 0.7, halfDepth: 0 }, Math.PI / 2) - 0.7) < 1e-15);
  });

  test("doubles over the half section by the oval's mirror symmetry", (): void => {
    const section = { halfWidth: 0.31, halfDepth: 0.37 };
    assert.ok(
      Math.abs(arcQuadrupedBarrel(section, Math.PI) - 2 * arcQuadrupedBarrel(section, Math.PI / 2)) < 1e-14,
    );
  });
});
