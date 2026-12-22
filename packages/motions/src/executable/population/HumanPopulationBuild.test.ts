import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { HumanPopulationBuild } from "./HumanPopulationBuild";
import { HumanPopulationConditional } from "./HumanPopulationConditional";
import { HumanPopulationEnds } from "./HumanPopulationEnds";
import { HumanPopulationSurvey } from "./HumanPopulationSurvey";
import { assertDeepClose } from "../../internal/test/motions/assertDeepClose";

describe("executable human population", () => {
  /** How near a closed form comes, mm, kg or a share: rounding only. */
  const EXACT: number = 1e-6;

  for (const end of HumanPopulationEnds.ENDS)
    test(`admits ${end.name} without unobserved stomion distances`, (): void => {
      const input: IAutoMovieHumanParameters = HumanPopulationBuild.params(end);
      const subject = HumanPopulationBuild.subject(end);
      assert.deepEqual(subject.parameters, input);
      assert.equal(subject.massKg, HumanPopulationEnds.measures(end).mass);
      assert.equal(input.head.upperFacialHeight, undefined);
      assert.equal(input.head.upperLipHeight, undefined);
      const result: ReturnType<typeof AutoMovieHumanParameters.admit> =
        AutoMovieHumanParameters.admit(input);
      if (!result.success) assert.fail(JSON.stringify(result.errors));
    });

  /**
   * Exercise the stock capture population from its survey model through the Human
   * input fields. Condition female mass on stature, read the declared and
   * surveyed bounds, then compare the tall and average cases with their
   * independent formulas.
   *
   * The conditional case uses the ANSUR 1988 female means of 1629.37 mm and 62.01
   * kg, their standard deviations of 63.604 mm and 8.351 kg, and correlation
   * 0.5287. The tall case fixes stature at 2.326 deviations above its mean. The
   * average case checks body fat percentage, cephalic index and left palm length
   * in the published Human input.
   */
  test("Exercise the stock capture population from its survey model through the Human input fields", () => {
    // 1. The conditioning.
    const r: number = 0.5287;
    const taller: HumanPopulationConditional.IMoments =
      HumanPopulationConditional.moments(
        "female",
        [{ index: 0, value: 1629.37 + 63.604 }],
        1,
      );
    assert.ok(nclose(taller.mean, 62.01 + r * 8.351, 1e-9) &&
        nclose(taller.sd, 8.351 * Math.sqrt(1 - r * r), 1e-9), "the bivariate regression");

    // 2. The limits.
    const limits: [number, number, number][] =
      HumanPopulationEnds.limits("female");
    assertDeepClose([
        limits[HumanPopulationConditional.index("stature")],
        limits[HumanPopulationConditional.index("mass")],
      ], [
        [0, 1450, 1870],
        [1, 41.3, 96.7],
      ], "stature narrowed, mass surveyed");

    // 3. An end's measures.
    function find(name: string): HumanPopulationEnds.IEnd {
      return HumanPopulationEnds.ENDS.find(
        (end: HumanPopulationEnds.IEnd): boolean => end.name === name,
      )!;
    }
    const tall: Record<HumanPopulationSurvey.Variable, number> =
      HumanPopulationEnds.measures(find("f-tall"));
    assert.ok(nclose(tall.stature, 1629.37 + 2.326 * 63.604, EXACT) &&
        nclose(tall.mass, 62.01 + r * 8.351 * 2.326, EXACT), "the 99th percentile stature and its regressed mass");

    // 4. The written inputs.
    const average: HumanPopulationEnds.IEnd = find("f-average");
    const x: Record<HumanPopulationSurvey.Variable, number> =
      HumanPopulationEnds.measures(average);
    const woman: IAutoMovieHumanParameters = HumanPopulationBuild.params(average);
    assert.ok(nclose(
        woman.body.anatomy!.bodyFatPercentage!,
        1.2 * 23.3357 + 0.23 * 26.2 - 5.4,
        EXACT,
      ) &&
        nclose(
          woman.head.cephalicIndex,
          (100 * x.headBreadth) / x.headLength,
          1e-9,
        ) &&
        nclose(
          woman.extremities!.hands!.left.palmLength,
          (x.handLength * 108.7) / 181.1,
          1e-9,
        ), "the fat percentage, the cephalic index and the palm");
  });

  test("writes what the survey does not measure from its nearest surveyed measure", () => {
    for (const end of HumanPopulationEnds.ENDS.filter(({ name }) => name.endsWith("-average"))) {
      const x: Record<HumanPopulationSurvey.Variable, number> =
        HumanPopulationEnds.measures(end);
      const { body: { anatomy }, head, extremities }: IAutoMovieHumanParameters =
        HumanPopulationBuild.params(end);
      assert.ok(nclose(anatomy.inseam!, x.crotchHeight - x.malleolusHeight, 1e-9));
      // A relaxed limb is slimmer than the same limb flexed.
      assert.ok(anatomy.upperArmCircumference! < x.bicepsFlexed);
      assert.ok(anatomy.forearmCircumference! < x.forearmFlexed);
      assert.ok(nclose(
        head.height - head.faceHeight,
        x.headLength * (end.sex === "female" ? 105.3 / 187.22 : 112 / 197.11),
        1e-9,
      ));
      assert.ok(nclose(
        extremities!.hands!.right.thumbLength,
        x.handLength * (end.sex === "female" ? 0.351 : 0.359),
        1e-9,
      ));
    }
  });

  test("leaves what no survey supplies to the Human's defaults", () => {
    for (const end of HumanPopulationEnds.ENDS) {
      const { body: { anatomy }, head, appearance, pigmentation, pose }: IAutoMovieHumanParameters =
        HumanPopulationBuild.params(end);
      assert.deepEqual([appearance, pigmentation, pose], [undefined, undefined, undefined]);
      assert.equal(anatomy.acrossBackShoulderWidth, undefined);
      assert.equal(anatomy.highHipCircumference, undefined);
      assert.deepEqual(Object.keys(head).sort(), [
        "cephalicIndex", "circumference", "earPair", "face", "faceHeight", "faceWidth",
        "height", "length", "mandibularLaterotrusion", "mandibularWidth",
        "minimumFrontalWidth", "mouthOpening",
      ]);
    }
  });
});
