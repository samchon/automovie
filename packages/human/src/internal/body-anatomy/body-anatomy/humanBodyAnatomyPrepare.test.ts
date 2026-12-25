import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { expect, test } from "vitest";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { HUMAN_SHOULDER_DATUM_FORWARD } from "../../arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "./HUMAN_BODY_ANATOMY_MEAN_AGE";
import { HUMAN_BODY_RELATIONS } from "./HUMAN_BODY_RELATIONS";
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

test("closes acrossBackShoulderWidth against final fat-derived mass when waist and hip are omitted", (): void => {
  const asked: number = 460;
  const def: IHumanBodyDefinition = prepare(
    { sex: "male", stature: STATURE, bodyFatPercentage: fat(110, 40, "male"), acrossBackShoulderWidth: asked },
    40,
  );
  const { biacromialBreadth, cervicaleHeight, acromialHeight, stature } = def.measures;
  const dz: number =
    (HUMAN_SHOULDER_DATUM_FORWARD - HUMAN_BODY_RELATIONS.cervicaleForward.value[1]) * stature;
  const chord: number = 2 * AutoMovieGeometryMath.hypot(
    biacromialBreadth / 2,
    AutoMovieGeometryMath.hypot(cervicaleHeight - acromialHeight, dz),
  );
  assert.ok(Math.abs(chord - asked) <= 1e-4, `asked ${asked}, got chord ${chord}`);
});

test("refuses invalid stated body measures rather than silently replacing them with estimates", (): void => {
  const person: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE.averageWoman.params;
  for (const invalid of [
    { sex: "female" as const, stature: 0 },
    { sex: "female" as const, stature: -100 },
    { sex: "female" as const, chestCircumference: Number.NaN },
    { sex: "male" as const, waistCircumference: Infinity },
    { sex: "female" as const, bodyFatPercentage: -5 },
    { sex: "female" as const, hipForward: Number.NaN },
  ]) {
    const params: IAutoMovieHumanParameters = { ...person, body: { anatomy: invalid } };
    assert.throws(() => humanBodyAnatomyPrepare(params), RangeError);
    assert.throws(() => AutoMovieHumanBodyAnatomy.resolve(params), RangeError);
  }
  // Signed anterior-posterior posture offsets remain valid when negative and finite.
  const signed: IHumanBodyDefinition = prepare({ sex: "female", stature: 1650, hipForward: -20, cervicaleForward: -55 });
  assert.equal(signed.measures.hipForward, -20);
  assert.equal(signed.measures.cervicaleForward, -55);
  // Non-positive fat-derived mass records a measured finding while preserving other measures.
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  humanBodyAnatomyPrepare({ ...person, body: { anatomy: { sex: "female", stature: STATURE, bodyFatPercentage: 8 }, ageYears: 60 } }, notes);
  assert.equal(notes.length, 1);
  assert.equal(notes[0]!.contract, "bodyFatPercentage");
  // Extreme tape ratios that clamp the US Navy body-fat estimate record a finding instead of clamping silently.
  const clampNotes: IAutoMovieConstructionDiagnostic[] = [];
  const clamped: IHumanBodyDefinition = humanBodyAnatomyPrepare(
    { ...person, body: { anatomy: { sex: "male", stature: 1850, neckCircumference: 460, waistCircumference: 620, hipCircumference: 950 } } },
    clampNotes,
  );
  assert.equal(clamped.measures.bodyFatPercentage, 3);
  assert.ok(clampNotes.some((n) => n.contract === "bodyFatPercentage" && n.detail.includes("clamped")));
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
