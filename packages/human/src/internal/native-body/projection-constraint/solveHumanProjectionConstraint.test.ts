import { describe, expect, it } from "vitest";

import type { AutoMovieHumanF1ProjectionConstraint } from "../../../generation/f1/AutoMovieHumanF1ProjectionConstraint";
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
    ): AutoMovieHumanF1ProjectionConstraint.ISolveReadResult {
      return { bareBust: 780, bust: 800 + 2 * p ** 1.2 };
    }
    const trueP: number = 62.5;
    const target: number = read(trueP).bust;
    const result: AutoMovieHumanF1ProjectionConstraint.ISolveResult =
      solveHumanProjectionConstraint(50, target, 1e-3, read, PARAMS);

    expect(result.status).toBe("resolved");
    expect(result.projection).toBeCloseTo(trueP, 5);
    expect(result.actual).toBeCloseTo(target, 5);
    expect(result.reason).toBeNull();
  });

  it("reports unavailable on flat unidentifiable plateaus or out-of-range targets", () => {
    // Flat response where multiple probes match the target.
    const flat: AutoMovieHumanF1ProjectionConstraint.ISolveResult =
      solveHumanProjectionConstraint(
        50,
        850,
        1,
        (): AutoMovieHumanF1ProjectionConstraint.ISolveReadResult => ({
          bareBust: 800,
          bust: 850,
        }),
        PARAMS,
      );
    expect(flat.status).toBe("unavailable");
    expect(flat.projection).toBeNull();

    // Target strictly above the highest probe value.
    const above: AutoMovieHumanF1ProjectionConstraint.ISolveResult =
      solveHumanProjectionConstraint(
        50,
        1200,
        0.5,
        (p: number): AutoMovieHumanF1ProjectionConstraint.ISolveReadResult => ({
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
    expect((): AutoMovieHumanF1ProjectionConstraint.ISolveResult =>
      solveHumanProjectionConstraint(
        50,
        840,
        0.5,
        (p: number): AutoMovieHumanF1ProjectionConstraint.ISolveReadResult => ({
          bareBust: 750,
          bust: 860 - Math.abs(p - 50),
        }),
        PARAMS,
      ),
    ).toThrow();

    // Physical inconsistency: bust < bareBust - tolerance.
    expect((): AutoMovieHumanF1ProjectionConstraint.ISolveResult =>
      solveHumanProjectionConstraint(
        50,
        840,
        0.5,
        (): AutoMovieHumanF1ProjectionConstraint.ISolveReadResult => ({
          bareBust: 860,
          bust: 850,
        }),
        PARAMS,
      ),
    ).toThrow();

    // Invalid parameters.
    expect((): AutoMovieHumanF1ProjectionConstraint.ISolveResult =>
      solveHumanProjectionConstraint(
        0,
        850,
        0.5,
        (): AutoMovieHumanF1ProjectionConstraint.ISolveReadResult => ({
          bareBust: 800,
          bust: 850,
        }),
        PARAMS,
      ),
    ).toThrow();
  });
});
