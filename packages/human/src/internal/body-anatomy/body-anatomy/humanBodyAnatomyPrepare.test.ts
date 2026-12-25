import assert from "node:assert/strict";

import type { AutoMovieHumanSex, IAutoMovieHumanBodyAnatomy, IAutoMovieHumanParameters } from "@automovie/interface";
import { expect, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "./HUMAN_BODY_ANATOMY_MEAN_AGE";
import type { IHumanBodyDefinition } from "./IHumanBodyDefinition";
import { humanBodyAnatomyPrepare } from "./humanBodyAnatomyPrepare";

const STATURE: number = 1750;

test.each(["female", "male"] as const)("the share of fat of a %s person gives the mass at the person's own age", (sex): void => {
  for (const mass of [55, 80, 120]) for (const age of [20, 40, 60]) {
    const read: IHumanBodyDefinition = prepare({ sex, stature: STATURE, bodyFatPercentage: fat(mass, age, sex) }, age);
    expect(read.mass).toBeCloseTo(mass, 6);
  }
});

test("without an age the mean age of the survey counts", (): void => {
  for (const [k, sex] of (["female", "male"] as const).entries()) {
    const anatomy: IAutoMovieHumanBodyAnatomy = { sex, stature: STATURE, bodyFatPercentage: 25 };
    assert.deepEqual(prepare(anatomy).measures, prepare(anatomy, HUMAN_BODY_ANATOMY_MEAN_AGE[k]).measures);
    assert.ok(prepare(anatomy, 60).mass < prepare(anatomy).mass);
  }
});

test("an age changes nobody whose trunk was taped", (): void => {
  const anatomy: IAutoMovieHumanBodyAnatomy = { sex: "male", stature: STATURE, bodyFatPercentage: 25, waistCircumference: 900 };
  const [young, old]: IHumanBodyDefinition[] = [prepare(anatomy, 20), prepare(anatomy, 60)];
  assert.equal(young!.mass, old!.mass);
  assert.deepEqual(young!.measures, old!.measures);
});

test("a share of fat that gives no positive mass leaves the body to the other measures", (): void => {
  const anatomy: IAutoMovieHumanBodyAnatomy = { sex: "female", stature: STATURE };
  const [lean, usual]: IHumanBodyDefinition[] = [prepare({ ...anatomy, bodyFatPercentage: 8 }, 60), prepare(anatomy, 60)];
  assert.equal(lean!.mass, usual!.mass);
  assert.ok(lean!.mass > 0);
  assert.deepEqual({ ...lean!.measures, bodyFatPercentage: 0 }, { ...usual!.measures, bodyFatPercentage: 0 });
});

test("three heavy people have three waists", (): void => {
  const waists: number[] = [120, 160, 200].map((mass) => prepare(
    { sex: "male", stature: STATURE, bodyFatPercentage: fat(mass, 40, "male") }, 40,
  ).measures.waistCircumference);
  assert.ok(waists[0]! < waists[1]! && waists[1]! < waists[2]!, waists.join(", "));
});

/** The person of a few measures and an age. */
function prepare(anatomy: IAutoMovieHumanBodyAnatomy, ageYears?: number): IHumanBodyDefinition {
  const person: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE.averageMan.params;
  return humanBodyAnatomyPrepare({ ...person, body: { anatomy, ...(ageYears === undefined ? {} : { ageYears }) } });
}

/** Percent of fat that Deurenberg et al. 1991 give a person of this mass. */
function fat(mass: number, age: number, sex: AutoMovieHumanSex): number {
  return 1.2 * mass / (STATURE / 1000) ** 2 + 0.23 * age - (sex === "male" ? 10.8 : 0) - 5.4;
}
