import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";

const MODELS = AutoMovieArchetypeCart.MODELS.figures.chariot as Readonly<
  Record<string, Readonly<Record<string, number | undefined>>>
>;

/**
 * A read chariot fixes the dimensions Carter's notes give. The SDK refuses a
 * value for such a dimension with the model's own figure as the reason, and it
 * admits a value for a dimension the model leaves free, at both ends of the
 * dimension's band.
 */
describe("a read chariot", () => {
  for (const [model, figures] of Object.entries(MODELS)) {
    test(`${model} refuses a wheel that is not its own, naming the figure`, () => {
      const own: number = figures.wheelDiameter!;
      const refused = AutoMovieArchetypeCart.create(
        { kind: "chariot", model, wheelDiameter: own + 0.05 } as never,
        1,
      );
      assert.equal(refused.success, false);
      if (refused.success) return;
      assert.ok(
        (refused.errors ?? []).some((error) =>
          error.reason.includes(`${model}'s own figure, ${own}`),
        ),
        (refused.errors ?? []).map((error) => error.reason).join("; "),
      );
    });

    for (const dimension of ["floorWidth", "poleLength"] as const) {
      if (figures[dimension] !== undefined) continue;
      const band = AutoMovieArchetypeCart.BANDS.chariot[dimension];
      test(`${model} admits its free ${dimension} at both ends of the band`, () => {
        for (const value of [band.minimum, band.maximum]) {
          const built = AutoMovieArchetypeCart.create(
            { kind: "chariot", model, [dimension]: value } as never,
            1,
          );
          assert.equal(
            built.success,
            true,
            `${dimension} ${value}: ${built.success ? "" : (built.errors ?? []).map((error) => error.reason).join("; ")}`,
          );
        }
      });
    }
  }
});
