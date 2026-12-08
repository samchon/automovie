import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { HumanPopulationAccess } from "./HumanPopulationAccess";
import { HumanPopulationAnchors } from "./HumanPopulationAnchors";
import { HumanPopulationAudit } from "./HumanPopulationAudit";
import { HumanPopulationBuild } from "./HumanPopulationBuild";
import { HumanPopulationEnds } from "./HumanPopulationEnds";

describe("executable human population audit", () => {
  /**
   * How far Ramanujan's first approximation may fall from the exact perimeter of
   * the 10 by 5 mm ellipse, mm: its truncation error leads with `-h³ / 512` of
   * `pi (a + b)`, `h = ((a - b) / (a + b))²` (Almkvist and Berndt 1988, Amer.
   * Math. Monthly 95:585), doubled here for the higher terms at `h = 1/9`.
   */
  const RAMANUJAN: number = (Math.PI * 15 * (1 / 9) ** 3) / 256;

  /**
   * Exercise the stock population's measurement audit, bilateral input coverage
   * and the unsurveyed thumb anchor. Compare a synthetic female parameter set's
   * waist-to-hip row with the survey band, count the rows with and without
   * extremities, and check the ellipse approximation used for perimeters.
   *
   * The waist-to-hip band uses the ANSUR 1988 women's mean of 0.7503 and standard
   * deviation of 0.0431. The upper endpoint passes and a value 0.001 past it
   * fails. The ellipse with 10 mm and 5 mm semi-axes checks the circumference
   * independently of the approximation.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Identifies the ratio and its adjacent boundary, the presence and absence of paired inputs, the thumb anchor mean and the perimeter approximation.
   * @evidence contracts/development/testing.md#behavioral-verification Calls the stock audit on a synthetic female Human input built from `f-average` and a clone with extremities removed. Reads the reported row and range/relation counts, calls the audit's pass predicate at and past the upper bound, then reads the thumb anchor and ellipse perimeter at their owners.
   * @evidence contracts/development/testing.md#independent-expectations Divide the synthetic waist (720 mm) by hip (960 mm) and use the survey mean plus and minus three deviations for the row endpoints. The enabled input families specify 34 range and 32 relation rows with extremities, and 24 and 20 without them. The female anchor pool's thumb-to-hand ratios independently give the anchor mean. The complete elliptic integral gives 48.4422411 mm, with a tolerance based on Ramanujan's truncation bound.
   */
  test("Exercise the stock population's measurement audit, bilateral input coverage and the unsurveyed thumb anchor", () => {
    const average: HumanPopulationEnds.IEnd = HumanPopulationEnds.ENDS.find(
      (end: HumanPopulationEnds.IEnd): boolean => end.name === "f-average",
    )!;
    const syntheticFemale: IAutoMovieHumanParameters = structuredClone(
      HumanPopulationBuild.params(average),
    );
    syntheticFemale.body.anatomy = {
      ...syntheticFemale.body.anatomy,
      waistCircumference: 720,
      hipCircumference: 960,
    };

    // 1. A relation row.
    const rows: HumanPopulationAudit.IRow[] = HumanPopulationAudit.audit(
      "synthetic-female",
      "female",
      syntheticFemale,
    );
    const waist: HumanPopulationAudit.IRow = rows.find(
      (row: HumanPopulationAudit.IRow): boolean =>
        row.site === "relation: natural waist / hip",
    )!;
    assert.ok(
      nclose(waist.value, 720 / 960, 1e-9) &&
        nclose(waist.low, 0.7503 - 3 * 0.0431, 1e-12) &&
        nclose(waist.high, 0.7503 + 3 * 0.0431, 1e-12) &&
        HumanPopulationAudit.passes({ ...waist, value: waist.high }) &&
        !HumanPopulationAudit.passes({ ...waist, value: waist.high + 1e-3 }),
      "her ratio against the women's band",
    );

    // 2. Paired inputs.
    const bare: IAutoMovieHumanParameters = structuredClone(syntheticFemale);
    delete bare.extremities;
    const plain: HumanPopulationAudit.IRow[] = HumanPopulationAudit.audit(
      "bare",
      "female",
      bare,
    );
    function count(of: HumanPopulationAudit.IRow[], prefix: string): number {
      return of.filter((row: HumanPopulationAudit.IRow): boolean =>
        row.site.startsWith(prefix),
      ).length;
    }
    assert.deepStrictEqual(
      [
        count(rows, "surveyed female range: "),
        count(rows, "relation: "),
        count(plain, "surveyed female range: "),
        count(plain, "relation: "),
      ],
      [34, 32, 24, 20],
      "a row per side of a paired input",
    );

    // 3. An anchor.
    function thumb(p: IAutoMovieHumanParameters): number {
      return (
        p.extremities!.hands!.left.thumbLength /
        p.extremities!.hands!.left.handLength
      );
    }
    const femaleReferences: readonly IAutoMovieHumanParameters[] =
      HumanPopulationAccess.REFERENCES.female;
    const expectedThumbMean: number =
      femaleReferences.reduce(
        (sum: number, person: IAutoMovieHumanParameters): number =>
          sum + thumb(person),
        0,
      ) / femaleReferences.length;
    assert.ok(
      nclose(
        HumanPopulationAnchors.ratio(
          "female",
          HumanPopulationAnchors.ANCHORS.thumbLength,
        ),
        expectedThumbMean,
        1e-12,
      ),
      "the mean thumb over hand length",
    );

    // 4. A perimeter.
    assert.ok(
      nclose(HumanPopulationAccess.ellipse(10, 5), 48.4422411, RAMANUJAN),
      "the ellipse",
    );
  });
});
