import type {
  IAutoMovieConstructionRealization,
  IAutoMovieConstructionSplit,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { ConstructionSplitSeam as S } from "../../../../tooling/test-runner/src/support/engine/construction/ConstructionSplitSeam";

/**
 * A curved-seam split refuses a profile it cannot realize.
 *
 * Fixture: `ConstructionSplitSeam` (host end circle R = 25 sqrt(1 - (30 /
 * 80)^2) mm at z = -30 split along [0, pi], forks A = (R, 0, -30) and B = (-R,
 * 0, -30), seam plane y = 0, legs at y = +-0.0105 with rails 0.03 m, profile
 * knots [0.008, 0.005], [0.0232, 0.006], [0.0383, 0.005] m, corner pi / 8, 32
 * columns, 4 rows).
 *
 * Scenarios:
 *
 * 1. A corner of pi / 2 is refused by admission naming "corner".
 * 2. Two knots at the same place are refused by admission naming "knot".
 * 3. A last knot at 0.05 m, beyond the 0.0463 m chord, leaves one diagnostic on
 *    the split naming the seam and no band.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names invalid corner, duplicate knot and local rejection of an out-of-span profile.
 * @evidence contracts/development/testing.md#behavioral-verification Runs each malformed profile separately, observing admission exceptions or the retained realization diagnostic and band population.
 * @evidence contracts/development/testing.md#independent-expectations The corner must stay below its upper angle. Coincident knots violate strict order. A 50 mm last knot cannot fit inside the authored 46.3 mm chord.
 */
export function test_engine_geometry_split_seam_refusals(): void {
  const bad: [IAutoMovieConstructionSplit.IProfile, string][] = [
    [{ knots: S.KNOTS, corner: Math.PI / 2 }, "corner"],
    [
      {
        knots: [
          { alongM: 0.01, depthM: 0.005 },
          { alongM: 0.01, depthM: 0.005 },
        ],
        corner: S.CORNER,
      },
      "knot",
    ],
  ];
  for (const [profile, word] of bad) {
    let message: string = "admitted";
    try {
      S.realize(S.split(profile));
    } catch (error: unknown) {
      message = error instanceof Error ? error.message : "refused";
    }
    TestValidator.predicate(`a bad ${word}`, message.includes(word));
  }
  const beyond: IAutoMovieConstructionRealization.IRealization = S.realize(
    S.split({ knots: [{ alongM: 0.05, depthM: 0.005 }], corner: S.CORNER }),
  );
  const kept: string = beyond.body.faces
    .map((f: { chain: string }): string => f.chain)
    .join(",");
  TestValidator.predicate(
    "a knot beyond the chord",
    beyond.diagnostics.some(
      (d: { node: string; detail: string }): boolean =>
        d.node === "split.legs" && d.detail.includes("seam"),
    ),
  );
  TestValidator.predicate("no band", !kept.includes("band"));
}
