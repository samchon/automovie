import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IMobilityAidConstructionDrawn } from "./IMobilityAidConstructionDrawn";
import { CANE_BANDS } from "./CANE_BANDS";
import { drawMobilityAidConstruction } from "./drawMobilityAidConstruction";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const POUND: number = AutoMovieArchetypeUnits.POUND;

describe("drawMobilityAidConstruction", (): void => {
  test("draws a cane's every dimension inside its bands", (): void => {
    const { d }: IMobilityAidConstructionDrawn<"tip"> = drawMobilityAidConstruction<"tip">(
      "cane",
      {},
      5,
    );
    for (const dimension of ["height", "diameter", "mass"] satisfies ("height" | "diameter" | "mass")[]) {
      const value: number | undefined = d[dimension];
      assert.ok(
        value !== undefined &&
          value >= CANE_BANDS[dimension].minimum &&
          value <= CANE_BANDS[dimension].maximum,
        `${dimension} ${value}`,
      );
    }
  });

  for (const [model, low, high, mass] of [
    ["adult", 32, 39, 7.5],
    ["junior", 25, 32.25, 7],
  ] satisfies ["adult" | "junior", number, number, number][])
    test(`takes the ${model} walker's read mass and draws its handle in that model's range`, (): void => {
      const { d }: IMobilityAidConstructionDrawn<"tip"> = drawMobilityAidConstruction<"tip">(
        "walker",
        { model },
        7,
      );
      assert.ok(d.mass !== undefined && Math.abs(d.mass - mass * POUND) < 1e-12);
      assert.ok(
        d.height !== undefined && d.height >= low * INCH && d.height <= high * INCH,
        `${d.height} m`,
      );
    });

  test("refuses an adult's handle height on the junior walker", (): void => {
    assert.throws(
      (): void => {
        drawMobilityAidConstruction<"tip">("walker", { model: "junior", height: 36 * INCH });
      },
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.archetype === "mobilityAid" &&
        error.axis === "height",
    );
  });
});
