import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanBodySources } from "../../body-anatomy/IHumanBodySources";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanLegHeights } from "../IHumanLegHeights";
import { HUMAN_LEG_BONES_HIP } from "../leg-bones/HUMAN_LEG_BONES_HIP";
import { HUMAN_LEG_BONES_KNEE } from "../leg-bones/HUMAN_LEG_BONES_KNEE";
import { humanLegHeightsOf } from "./humanLegHeightsOf";

const TOLERANCE: number = 1e-6;

test.each(["female", "male"] as const)("the average %s has the surveyed shares of the stature", (sex) => {
  const mean = (name: "stature" | "mass" | "inseam" | "ankleHeight" | "midpatellaHeight"): number =>
    HUMAN_MEASURE_TABLE[sex][name][0]!;
  const stature: number = mean("stature");
  const usual: IHumanLegHeights.ILandmarks = {
    crotch: mean("inseam") + mean("ankleHeight"), midpatella: mean("midpatellaHeight"),
  };
  const longer: IHumanLegHeights.ILandmarks = { crotch: usual.crotch + 20, midpatella: usual.midpatella + 10 };
  const { left, right } = humanLegHeightsOf({
    sex, stature, mass: mean("mass"), legs: { left: usual, right: longer },
  });
  assert.ok(nclose(left.hip, HUMAN_LEG_BONES_HIP * stature, TOLERANCE));
  assert.ok(nclose(left.knee, HUMAN_LEG_BONES_KNEE * stature, TOLERANCE));
  assert.ok(nclose(right.hip - left.hip, 20, TOLERANCE));
  assert.ok(nclose(right.knee - left.knee, 10, TOLERANCE));
});

test("the flesh of a heavy person lowers the crotch and not the hip", () => {
  const { female } = HUMAN_MEASURE_TABLE;
  const at = (mass: number, crotch: number): number => {
    const leg: IHumanLegHeights.ILandmarks = { crotch, midpatella: female.midpatellaHeight[0]! };
    return humanLegHeightsOf({ sex: "female", stature: female.stature[0]!, mass, legs: { left: leg, right: leg } }).left.hip;
  };
  assert.ok(at(110, 750) > at(62, 750));
});

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("the legs of the %s", (_name, { params }) => {
  const prepare = (anatomy: Readonly<{ inseam?: number; midpatellaHeight?: number }>): IHumanBodySources.IOriginal =>
    humanBodyLawPrepareSources({
      ...params,
      body: { ...params.body, anatomy: { ...params.body.anatomy, ...anatomy } },
    });
  const { measures, limbs }: IHumanBodySources.IOriginal = prepare({});
  const stated = { inseam: measures.inseam, midpatellaHeight: measures.midpatellaHeight };
  const heights = (anatomy: typeof stated): IHumanLegHeights.IOutput => prepare(anatomy).limbs.legs.left;

  test("stand the hip over the crotch and the knee over the ankle", () => {
    const { hip, knee } = limbs.legs.left;
    assert.ok(hip > limbs.crotch, `${hip} ${limbs.crotch}`);
    assert.ok(hip > knee && knee > Math.max(limbs.feet.left.ankle, limbs.feet.right.ankle));
  });

  test("a stated inseam moves the hip and a stated kneecap the knee, each by its own difference", () => {
    const base: IHumanLegHeights.IOutput = heights(stated);
    const longer: number = 0.03 * measures.stature;
    const long: IHumanLegHeights.IOutput = heights({ ...stated, inseam: stated.inseam + longer });
    const high: IHumanLegHeights.IOutput = heights({ ...stated, midpatellaHeight: stated.midpatellaHeight + longer });
    // The mass of these people is likely from their other measures, so it moves a little with one of them.
    assert.ok(nclose(long.hip - base.hip, longer, longer / 5), `${long.hip - base.hip}`);
    assert.ok(Math.abs(long.knee - base.knee) < longer / 5);
    assert.ok(nclose(high.knee - base.knee, longer, longer / 5), `${high.knee - base.knee}`);
    assert.ok(Math.abs(high.hip - base.hip) < longer / 5);
  });

  test("the joints of both legs take the stated heights", () => {
    const longer: number = 0.03 * measures.stature;
    const [short, long] = [stated, { inseam: stated.inseam + longer, midpatellaHeight: stated.midpatellaHeight + longer }]
      .map((anatomy) => prepare(anatomy).limbRest());
    for (const side of ["left", "right"] as const) {
      assert.ok(long!.leg(side).hip[1] > short!.leg(side).hip[1]);
      assert.ok(long!.leg(side).knee[1] > short!.leg(side).knee[1]);
      assert.equal(long!.leg(side).ankle[0], short!.leg(side).ankle[0]);
    }
  });

  test("a left leg that is 20 mm longer raises its own hip and knee by 20 mm", () => {
    const own = { inseam: stated.inseam + 20, midpatellaHeight: stated.midpatellaHeight + 20 };
    const [equal, unequal]: IHumanBodySources.IOriginal[] = [undefined, { left: own, right: {} }].map((legs) =>
      humanBodyLawPrepareSources({
        ...params,
        body: { ...params.body, anatomy: { ...params.body.anatomy, ...stated } },
        extremities: { ...params.extremities, ...(legs && { legs }) },
      }));
    const [before, after] = [equal!.limbRest(), unequal!.limbRest()];
    assert.ok(nclose(after.leg("left").hip[1] - before.leg("left").hip[1], 20, TOLERANCE));
    assert.ok(nclose(after.leg("left").knee[1] - before.leg("left").knee[1], 20, TOLERANCE));
    assert.deepEqual(after.leg("right"), before.leg("right"));
    assert.equal(unequal!.limbs.crotch, equal!.limbs.crotch);
  });

  test("a leg that was measured on one side alone counts for both", () => {
    const anatomy = { ...params.body.anatomy };
    delete anatomy.inseam;
    delete anatomy.midpatellaHeight;
    const { left, right } = humanBodyLawPrepareSources({
      ...params,
      body: { ...params.body, anatomy },
      extremities: { ...params.extremities, legs: { left: stated, right: {} } },
    }).limbs.legs;
    assert.deepEqual(right, left);
  });
});
