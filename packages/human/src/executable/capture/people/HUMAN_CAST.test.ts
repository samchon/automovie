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
import { humanSurveyCast } from "./humanSurveyCast";

test("cast coverage counts distinct resolved heads and records omissions by input", (): void => {
  const cast = humanSurveyCast();
  const distribution = new Map<string, number>();
  const heads = new Set<string>();
  const inventory = new Map<string, Set<string>>();
  function record(id: string, path: string, value: unknown): void {
    if (value === undefined) return;
    if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) record(id, path ? `${path}.${key}` : key, child);
      return;
    }
    const authors = inventory.get(path) ?? new Set<string>();
    authors.add(id);
    inventory.set(path, authors);
  }
  for (const [id, { parameters, massKg }] of Object.entries(cast)) {
    const ageYears = parameters.body.ageYears!;
    const band = [12, 18, 35, 60, 75, Infinity].find((end) => ageYears < end);
    const key = `${band}.${parameters.body.anatomy.sex}`;
    distribution.set(key, (distribution.get(key) ?? 0) + 1);
    record(id, "", parameters);
    const result = AutoMovieHumanParameters.resolve(parameters, { type: "mass", massKg, ageYears });
    assert.ok(result.success, id);
    assert.deepEqual(result.value.author.parameters, parameters, id);
    const head = humanHeadAnatomyResolve(parameters, result.value.measures);
    assert.equal(head.mandibularWidth, parameters.head.mandibularWidth, id);
    const identity = JSON.stringify(head);
    assert.ok(!heads.has(identity), `Repeated head at ${id}`);
    heads.add(identity);
  }
  assert.equal(heads.size, 100);
  assert.equal(distribution.size, 12);
  for (const path of ["head.face.nose.width", "head.earPair.left.length", "head.face.eyePair.right.canthalTilt"])
    assert.equal(inventory.get(path)?.size, heads.size, path);
  for (const id of ["eli", "mai", "alex", "ada"]) {
    assert.ok(!inventory.get("pigmentation.melanin")?.has(id), id);
    assert.ok(inventory.get("pigmentation.melanin")?.has(`${id}-2`), id);
    assert.ok(inventory.get("appearance.skin.oiliness")?.has(`${id}-3`), id);
  }
});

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
