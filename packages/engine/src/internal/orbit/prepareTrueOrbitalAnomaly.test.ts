import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareMeanOrbitalAnomaly } from "./prepareMeanOrbitalAnomaly";
import { prepareTrueOrbitalAnomaly } from "./prepareTrueOrbitalAnomaly";

describe("prepareTrueOrbitalAnomaly", () => {
  test("inverts the mean anomaly of an ellipse and a hyperbola", () => {
    for (const [ecc, anomalies] of [
      [0.3, [-2.5, -0.1, 0, 0.8, 3]],
      [1.7, [-1.8, 0, 0.6, 2]],
    ] as const) {
      const mean = prepareMeanOrbitalAnomaly(ecc);
      const inverse = prepareTrueOrbitalAnomaly(ecc);
      for (const nu of anomalies) assert.ok(nclose(inverse(mean(nu)), nu, 1e-9), `e=${ecc} nu=${nu}`);
    }
  });
});
