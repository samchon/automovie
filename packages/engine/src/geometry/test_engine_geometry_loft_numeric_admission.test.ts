import {
  AutoMovieEngineConstruction,
  AutoMovieEngineLoftContract,
} from "@automovie/engine";
import type { IAutoMovieLoftWorldJetLocal } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { throwsError } from "../../../../test/src/features/internal/throwsError";

/**
 * Admit physical stations and three-dimensional ring coordinates before using
 * their ordered gaps and projected area. World placement evaluates the full
 * frame product rule and keeps overflow and foreign getter failures observable
 * at their respective boundaries.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names borrowed valid geometry, analytic world derivatives, station rise refusals and failure precedence.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the real station and ring checks and the public world-jet placement. Exercises a nonpositive least step, a short rise, finite overflow and a later required getter.
 * @evidence contracts/development/testing.md#independent-expectations Three vertices form a right triangle in X/Z whatever their finite heights. The world derivatives follow from separately chosen axis motions and local coefficients, including the two first-derivative products in world ss and st.
 */
export function test_engine_geometry_loft_numeric_admission(): void {
  const stations: readonly number[] = [-2, 0, 2];
  TestValidator.predicate(
    "a finite sequence on the exact minimum rise is borrowed",
    AutoMovieEngineLoftContract.stations("loft", stations, 2) === stations,
  );
  for (const [values, least, reason] of [
    [[0, 2], 0, "positive least step"],
    [[0, 1], 2, "must rise by at least 2 mm"],
  ] as const)
    TestValidator.predicate(
      "station check identifies " + reason,
      throwsError(
        () => AutoMovieEngineLoftContract.stations("loft", values, least),
        ["loft", reason],
      ),
    );

  const ring: readonly (readonly [number, number, number])[] = [
    [0, 2, 0],
    [1, -1, 0],
    [0, 3, 1],
  ];
  TestValidator.predicate(
    "finite elevation does not affect the right triangle's horizontal area",
    AutoMovieEngineLoftContract.ring("loft", 4, ring) === ring,
  );
  const local: IAutoMovieLoftWorldJetLocal = {
    p: [2, 3],
    s: [5, 7],
    t: [17, 19],
    ss: [11, 13],
    st: [23, 29],
    tt: [31, 37],
  };
  const frame: number[][] = [
    [10, 20, 30, 1, 0, 0, 0, 0, 1],
    [1, 2, 3, 0, 2, 0, 0, 3, 0],
    [4, 5, 6, 0, 0, 5, 7, 0, 0],
  ];
  const world = AutoMovieEngineConstruction.loftWorldJet(local, frame);
  TestValidator.equals("world p, s, t, ss, st and tt", world, {
    p: [12, 20, 33],
    s: [6, 15, 10],
    t: [17, 0, 19],
    ss: [36, 67, 29],
    st: [23, 91, 29],
    tt: [31, 0, 37],
  });
  const scaled: number[][] = frame.map((row) => [...row]);
  scaled[0]![3] = 2;
  TestValidator.predicate(
    "finite multiplication overflow throws",
    throwsError(
      () =>
        AutoMovieEngineConstruction.loftWorldJet(
          { ...local, t: [Number.MAX_VALUE, 19] },
          scaled,
        ),
      "The world total2 overflows binary64.",
    ),
  );

  const marker: Error = new Error("second phase component getter");
  const tangent: [number, number] = [...local.t];
  Object.defineProperty(tangent, 1, {
    get(): never {
      throw marker;
    },
  });
  let seen: unknown;
  try {
    AutoMovieEngineConstruction.loftWorldJet({ ...local, t: tangent }, frame);
  } catch (caught) {
    seen = caught;
  }
  TestValidator.predicate(
    "a required getter retains its exact error",
    seen === marker,
  );
}
