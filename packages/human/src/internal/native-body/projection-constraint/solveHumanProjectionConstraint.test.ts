import { describe, expect, it } from "vitest";

import type { IHumanProjectionConstraintParams } from "./IHumanProjectionConstraintParams";
import { solveHumanProjectionConstraint } from "./solveHumanProjectionConstraint";

const PARAMS: IHumanProjectionConstraintParams = {
  minRatio: 0.5,
  maxRatio: 1.5,
  probeCount: 5,
  rootTolerance: 1e-6,
  maxIterations: 48,
};

describe("solveHumanProjectionConstraint", () => {
  it("inverts a strictly monotone nonlinear bust-tape response to within tolerance", () => {
    // Closed-form strictly increasing synthetic tape: bust(p) = 800 + 2 * p^1.2, bareBust = 780.
    function read(
      p: number,
    ): ReturnType<Parameters<typeof solveHumanProjectionConstraint>[3]> {
      return { bareBust: 780, bust: 800 + 2 * p ** 1.2 };
    }
    const trueP: number = 62.5;
    const target: number = read(trueP).bust;
    const result: ReturnType<typeof solveHumanProjectionConstraint> =
      solveHumanProjectionConstraint(50, target, 1e-3, read, PARAMS);

    expect(result.status).toBe("resolved");
    expect(result.projection).toBeCloseTo(trueP, 5);
    expect(result.actual).toBeCloseTo(target, 5);
    expect(result.reason).toBeNull();
  });

  it("reports unavailable on flat unidentifiable plateaus or out-of-range targets", () => {
    // Flat response where multiple probes match the target.
    const flat: ReturnType<typeof solveHumanProjectionConstraint> =
      solveHumanProjectionConstraint(
        50,
        850,
        1,
        (): ReturnType<Parameters<typeof solveHumanProjectionConstraint>[3]> => ({
          bareBust: 800,
          bust: 850,
        }),
        PARAMS,
      );
    expect(flat.status).toBe("unavailable");
    expect(flat.projection).toBeNull();

    // Target strictly above the highest probe value.
    const above: ReturnType<typeof solveHumanProjectionConstraint> =
      solveHumanProjectionConstraint(
        50,
        1200,
        0.5,
        (p: number): ReturnType<Parameters<typeof solveHumanProjectionConstraint>[3]> => ({
          bareBust: 780,
          bust: 800 + p,
        }),
        PARAMS,
      );
    expect(above.status).toBe("unavailable");
    expect(above.projection).toBeNull();
  });

  it("refuses non-monotone responses, bust shorter than bareBust, and invalid parameters", () => {
    // Non-monotone response: decreases past p = 50.
    expect((): ReturnType<typeof solveHumanProjectionConstraint> =>
      solveHumanProjectionConstraint(
        50,
        840,
        0.5,
        (p: number): ReturnType<Parameters<typeof solveHumanProjectionConstraint>[3]> => ({
          bareBust: 750,
          bust: 860 - Math.abs(p - 50),
        }),
        PARAMS,
      ),
    ).toThrow();

    // Physical inconsistency: bust < bareBust - tolerance.
    expect((): ReturnType<typeof solveHumanProjectionConstraint> =>
      solveHumanProjectionConstraint(
        50,
        840,
        0.5,
        (): ReturnType<Parameters<typeof solveHumanProjectionConstraint>[3]> => ({
          bareBust: 860,
          bust: 850,
        }),
        PARAMS,
      ),
    ).toThrow();

    // Invalid parameters.
    expect((): ReturnType<typeof solveHumanProjectionConstraint> =>
      solveHumanProjectionConstraint(
        0,
        850,
        0.5,
        (): ReturnType<Parameters<typeof solveHumanProjectionConstraint>[3]> => ({
          bareBust: 800,
          bust: 850,
        }),
        PARAMS,
      ),
    ).toThrow();
  });
});
