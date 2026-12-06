import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { BOW_STRING } from "./BOW_STRING";
import { bowLimbs } from "./bowLimbs";

/** A 70-inch recurve braced at 9 inches, drawn 20 inches past the brace, metres. */
const HALF: number = 0.889;
const BRACE: number = 0.2286;
const TRAVEL: number = 0.508;
const REACH: number = Math.hypot(HALF, BRACE);
const ALPHA: number = Math.atan2(BRACE, HALF);

/** The turned limb tip's distance from the nock drawn `x` past the brace. */
function stringHalf(x: number, degrees: number): number {
  const phi: number = (degrees * Math.PI) / 180;
  return Math.hypot(REACH * Math.cos(ALPHA + phi), REACH * Math.sin(ALPHA + phi) - (BRACE + x));
}

describe("bowLimbs", (): void => {
  test("turns each limb so its tip stays the string's half length from the drawn nock at every row", (): void => {
    for (const [x, degrees] of bowLimbs(HALF, BRACE, TRAVEL))
      assert(Math.abs(stringHalf(x, degrees) - HALF) <= 1e-12, `row ${x}: ${stringHalf(x, degrees)}`);
  });

  test("runs from the neutral brace to the full travel, the turn rising with it", (): void => {
    const rows = bowLimbs(HALF, BRACE, TRAVEL);
    assert.deepEqual(rows[0], [0, 0]);
    assert.equal(rows[rows.length - 1]?.[0], TRAVEL);
    for (let k: number = 1; k < rows.length; ++k) {
      const [before, row] = [rows[k - 1], rows[k]];
      assert(before !== undefined && row !== undefined, `row ${k}`);
      assert(row[0] > before[0] && row[1] > before[1], `row ${k} rises`);
    }
  });

  test("spaces the rows so a turn read linearly between two keeps the string within its tolerance at their middle", (): void => {
    const rows = bowLimbs(HALF, BRACE, TRAVEL);
    for (let k: number = 1; k < rows.length; ++k) {
      const [before, row] = [rows[k - 1], rows[k]];
      assert(before !== undefined && row !== undefined, `row ${k}`);
      const middle: number = before[0] + (row[0] - before[0]) / 2;
      assert(Math.abs(stringHalf(middle, (before[1] + row[1]) / 2) - HALF) <= BOW_STRING, `between rows ${k - 1} and ${k}`);
    }
  });

  test("gives a zero stroke the neutral row alone", (): void => {
    assert.deepEqual(bowLimbs(HALF, BRACE, 0), [[0, 0]]);
  });

  test("refuses nonpositive dimensions, a negative travel and a draw past the limb and string triangle", (): void => {
    const most: number = REACH - BRACE + HALF;
    for (const [half, brace, travel, axis] of [
      [0, BRACE, TRAVEL, "half"],
      [HALF, -0.1, TRAVEL, "brace"],
      [HALF, BRACE, -0.01, "travel"],
      [HALF, BRACE, most * 1.001, "travel"],
    ] satisfies [number, number, number, "half" | "brace" | "travel"][])
      assert.throws(
        (): unknown => bowLimbs(half, brace, travel),
        (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === axis,
        `${axis}: ${half}, ${brace}, ${travel}`,
      );
  });
});
