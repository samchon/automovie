import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { projectPhysicalSupportReach } from "./projectPhysicalSupportReach";

describe("projectPhysicalSupportReach", () => {
  const input = { maximumTranslation: 0.25, iterations: 8, tolerance: 1e-12 };

  it("applies a common translation to the original support declarations", () => {
    // Both targets lie 1 m from their origins with reach 0.75: shift by 0.25.
    const supports = [
      Object.freeze({ origin: Object.freeze(point()), target: Object.freeze(point(1)), radius: 0.75 }),
      Object.freeze({ origin: Object.freeze(point(0, 1)), target: Object.freeze(point(1, 1)), radius: 0.75 }),
    ];
    assert.deepEqual(projectPhysicalSupportReach({ ...input, supports }), {
      translation: point(0.25),
      maximumExcess: 0,
      converged: true,
    });
  });

  it("reports the residual of incompatible supports at the translation limit", () => {
    // Opposite targets 2 m away with reach 0.5: after the 0.25 limit the left
    // excess is |-2 - 0.25| - 0.5 = 1.75.
    const supports = [-2, 2].map((x) => ({ origin: point(), target: point(x), radius: 0.5 }));
    assert.deepEqual(projectPhysicalSupportReach({ ...input, supports }), {
      translation: point(0.25),
      maximumExcess: 1.75,
      converged: false,
    });
  });
});

function point(x = 0, y = 0, z = 0): { x: number; y: number; z: number } {
  return { x, y, z };
}
