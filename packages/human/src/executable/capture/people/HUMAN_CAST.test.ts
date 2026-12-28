import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../../generation/anatomy/AutoMovieHumanParameters";
import type { IHumanBodyDefinition } from "../../../internal/body-anatomy/body-anatomy/IHumanBodyDefinition";
import { humanBodyAnatomyPrepare } from "../../../internal/body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanHeadAnatomyResolve } from "../../../internal/head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_CAST } from "./HUMAN_CAST";

test("the cast keeps authored observations through survey completion", (): void => {
  for (const [id, { parameters, massKg }] of Object.entries(HUMAN_CAST)) {
    const { anatomy, ageYears }: IAutoMovieHumanParameters["body"] = parameters.body;
    assert.ok(ageYears !== undefined, id);
    const prior: IAutoMovieHumanSurveyPrior = { type: "mass", massKg, ageYears };
    const result: ReturnType<typeof AutoMovieHumanParameters.resolve> =
      AutoMovieHumanParameters.resolve(parameters, prior);
    assert.ok(result.success, id);
    const { estimate, measures, author }: AutoMovieHumanParameters.IResolution = result.value;
    assert.deepEqual(estimate.prior, prior, id);
    assert.deepEqual(author.parameters, parameters, id);
    for (const key of Object.keys(anatomy) as (keyof IAutoMovieHumanBodyAnatomy)[])
      assert.equal(measures[key], anatomy[key], `${id}.${key}`);
    if (ageYears < 17 || ageYears > 58)
      assert.ok(result.warnings?.some((warning: IAutoMovieHumanError): boolean =>
        warning.path === "$.prior.ageYears"), id);
  }
});

// The 1st and 99th percentiles of ANSUR 1988, as the cast states them. Imani, Luiza, Grace and every man once had 1.60 to 1.66.
test("the chest tape of each adult goes round the breadth and the depth as it does on measured people", (): void => {
  const off: string[] = Object.entries(HUMAN_CAST).flatMap(([id, { parameters: { body: { ageYears, anatomy } } }]) => {
    if (ageYears! < 18) return [];
    const { sex, chestCircumference, chestBreadth, chestDepth }: IAutoMovieHumanBodyAnatomy = anatomy;
    const share: number = chestCircumference! / (chestBreadth! + chestDepth!);
    const [least, most]: readonly [number, number] = sex === "female" ? [1.654, 1.85] : [1.674, 1.853];
    return share >= least && share <= most ? [] : [`${id} ${share.toFixed(3)}`];
  });
  assert.deepEqual(off, []);
});

test("equal stature preserves independent frame, girth and facial choices", (): void => {
  for (const [lean, heavy, strong, middle] of [
    [HUMAN_CAST.hana, HUMAN_CAST.imani, HUMAN_CAST.amara, HUMAN_CAST.mira],
    [HUMAN_CAST.ilyas, HUMAN_CAST.jun, HUMAN_CAST.caio, HUMAN_CAST.tomas],
  ]) {
    const a: IHumanBodyDefinition = humanBodyAnatomyPrepare(lean.parameters);
    const b: IHumanBodyDefinition = humanBodyAnatomyPrepare(heavy.parameters);
    const c: IHumanBodyDefinition = humanBodyAnatomyPrepare(strong.parameters);
    const d: IHumanBodyDefinition = humanBodyAnatomyPrepare(middle.parameters);
    const reference: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(d.params, d.measures);
    for (const person of [a, b, c]) {
      const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(person.params, person.measures);
      assert.equal(person.measures.stature, d.measures.stature);
      assert.notEqual(head.mandibularWidth, reference.mandibularWidth);
      assert.notEqual(head.face.nose.protrusion, reference.face.nose.protrusion);
    }
    assert.ok(a.measures.upperArmCircumference < d.measures.upperArmCircumference);
    assert.ok(d.measures.upperArmCircumference < c.measures.upperArmCircumference);
    assert.ok(c.measures.bodyFatPercentage < d.measures.bodyFatPercentage);
    assert.ok(b.measures.bodyFatPercentage > d.measures.bodyFatPercentage);
    assert.ok(b.measures.waistDepth > c.measures.waistDepth);
    assert.ok(b.measures.biacromialBreadth < c.measures.biacromialBreadth);
    assert.ok(b.measures.bicristalBreadth > c.measures.bicristalBreadth);
  }
});
