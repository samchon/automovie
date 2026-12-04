import { AutoMovieEngineConstructionSplitEdge } from "@automovie/engine";
import type {
  IAutoMovieConstructionBandEdge,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/features/internal/predicates";

/**
 * A carried split band's `clock` inverts its rail correspondence on one turn of
 * its clock (`AutoMovieEngineConstructionSplitEdge.carried`).
 *
 * The band's `rail(c)` gives the child's phase at band clock `c`, the periodic
 * cubic through the columns' child phases; `clock(phase)` is its inverse, read
 * on the turn of the clock the phase falls on.
 *
 * Scenarios, on four columns over one turn (2π):
 *
 * 1. Columns whose child phases advance unevenly (0, 1.2, 3.0, 4.4): for clocks
 *    across the turn, `clock` of the rail's phase returns the clock.
 * 2. The same phases a whole number of turns on, or back, return the same clock.
 * 3. The phase one turn past the first column's lands on clock 0, the seam.
 * 4. Columns whose phases fall (0, -1.5, -3.1, -4.6), a child laid against the
 *    band's clock, invert the same way.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the correspondence, its inverse, the lap wrap, the seam and a reversed child.
 * @evidence contracts/development/testing.md#behavioral-verification Carries a band through the public owner and reads its rail and clock members.
 * @evidence contracts/development/testing.md#independent-expectations A function and its inverse compose to the identity; a periodic correspondence shifted by whole turns keeps its clock.
 */
export function test_engine_geometry_construction_rail_phase(): void {
  const turn: number = 2 * Math.PI;
  const clocks: number[] = Array.from(
    { length: 24 },
    (_: unknown, k: number): number => ((k + 0.37) * turn) / 24,
  );

  // 1-3. A child advancing with the clock.
  const forward: IAutoMovieConstructionBandEdge = carried([0, 1.2, 3.0, 4.4]);
  TestValidator.predicate(
    "clock inverts the rail's phase across the turn",
    clocks.every((c: number): boolean =>
      nclose(forward.clock(forward.rail(c)[1]), c, 1e-9),
    ),
  );
  TestValidator.predicate(
    "whole turns on or back keep the clock",
    clocks.every((c: number): boolean =>
      [1, -2].every((lap: number): boolean =>
        nclose(forward.clock(forward.rail(c)[1] + lap * turn), c, 1e-9),
      ),
    ),
  );
  TestValidator.predicate(
    "one turn past the first column lands on the seam",
    nclose(forward.clock(forward.rail(0)[1] + turn), 0, 1e-9),
  );

  // 4. A child laid against the clock.
  const backward: IAutoMovieConstructionBandEdge = carried([
    0, -1.5, -3.1, -4.6,
  ]);
  TestValidator.predicate(
    "a reversed child inverts the same way",
    clocks.every((c: number): boolean =>
      nclose(backward.clock(backward.rail(c)[1]), c, 1e-9),
    ),
  );
}

/* A band carried onto a child with the given column phases. */
function carried(phases: readonly number[]): IAutoMovieConstructionBandEdge {
  const result: IAutoMovieResult<IAutoMovieConstructionBandEdge> =
    AutoMovieEngineConstructionSplitEdge.carried(
      FLAT,
      10,
      FLAT,
      (): [number, number, number] => [0, 0, 0],
      phases,
    );
  if (result.success === false) throw new Error(result.reason);
  return result.value;
}

/* A flat surface whose points the clock never reads. */
const FLAT: IAutoMovieSolidSurface = {
  name: "flat",
  orientation: 1,
  jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => ({
    p: [u, v, 0],
    u: [1, 0, 0],
    v: [0, 1, 0],
    uu: [0, 0, 0],
    uv: [0, 0, 0],
    vv: [0, 0, 0],
  }),
};
