import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "./HUMAN_BODY_ANATOMY_MEAN_AGE";
import type { IHumanBodyDefinition } from "./IHumanBodyDefinition";
import { humanBodyAnatomyPrepare } from "./humanBodyAnatomyPrepare";

const STATURE: number = 1750;

test.each(["averageWoman", "averageMan", "unequalWoman", "heavyMan"] as const)(
  "surface-only body measurements preserve %s calipers, asymmetric seat height and ordered findings",
  (name) => {
    const base = HUMAN_TEST_PEOPLE[name].params;
    const { buttockHeight: _, ...anatomy } = base.body.anatomy;
    const sparse = { ...base, body: { ...base.body, anatomy } };
    const complete = humanBodyAnatomyPrepare(base).measures;
    for (const person of [sparse, { ...base, body: { ...base.body, anatomy: complete } }, sparse]) {
      const fullNotes: IAutoMovieConstructionDiagnostic[] = [];
      const skinNotes: IAutoMovieConstructionDiagnostic[] = [];
      const full = humanBodyAnatomyPrepare(person, fullNotes);
      const measured = humanBodyAnatomyPrepare(person, skinNotes, "measures");
      assert.deepEqual(measured, full.measures);
      assert.deepEqual(skinNotes, fullNotes);
    }
  },
);

test.each(["female", "male"] as const)("the share of fat of a %s person gives the mass at the person's own age", (sex): void => {
  for (const mass of [55, 80, 120]) for (const age of [20, 40, 60]) {
    const read: IHumanBodyDefinition = prepare({ sex, stature: STATURE, bodyFatPercentage: fat(mass, age, sex) }, age);
    assert.ok(Math.abs(read.mass - mass) < 10 ** -6 / 2);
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
  const { biacromialBreadth, cervicaleHeight, acromialHeight, cervicaleForward } = def.measures;
  const dz: number = humanAcromionForward(def.measures) - cervicaleForward;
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
    { sex: "female" as const, chestCircumference: -900 },
    { sex: "male" as const, waistCircumference: 0 },
    { sex: "female" as const, bodyFatPercentage: -5 },
    { sex: "female" as const, neckCircumference: -1 },
  ]) {
    const params: IAutoMovieHumanParameters = { ...person, body: { anatomy: invalid } };
    assert.throws(() => humanBodyAnatomyPrepare(params), RangeError);
    assert.throws(() => AutoMovieHumanBodyAnatomy.resolve(params), RangeError);
  }
});

test("allows backward offsets of both posture landmarks", () => {
  const signed: IHumanBodyDefinition = prepare({ sex: "female", stature: 1650, hipForward: -20, cervicaleForward: -55 });
  assert.equal(signed.measures.hipForward, -20);
  assert.equal(signed.measures.cervicaleForward, -55);
});

test("a non-positive mass from fat leaves the remaining measures in use", () => {
  const person = HUMAN_TEST_PEOPLE.averageWoman.params;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  humanBodyAnatomyPrepare({ ...person, body: { anatomy: { sex: "female", stature: STATURE, bodyFatPercentage: 8 }, ageYears: 60 } }, notes);
  assert.equal(notes.length, 1);
  assert.equal(notes[0]!.contract, "bodyFatPercentage");
});

test("the estimate from the tapes carries its clamp finding to the person", () => {
  const person = HUMAN_TEST_PEOPLE.averageWoman.params;
  const clampNotes: IAutoMovieConstructionDiagnostic[] = [];
  const clamped: IHumanBodyDefinition = humanBodyAnatomyPrepare(
    { ...person, body: { anatomy: { sex: "male", stature: 1850, neckCircumference: 460, waistCircumference: 620, hipCircumference: 950 } } },
    clampNotes,
  );
  assert.equal(clamped.measures.bodyFatPercentage, 3);
  assert.ok(clampNotes.some((n) => n.contract === "bodyFatPercentage" && n.detail.includes("clamped")));
});

test.each([["female", 1629], ["male", 1756]] as const)("a %s person who states no posture leans forward from the ankles as the surveyed do", (sex, stature): void => {
  const { hipForward, cervicaleForward }: IHumanBodyDefinition["measures"] = prepare({ sex, stature }).measures;
  // Four of five groups on a force plate have the hip 45 to 64 mm before the ankles (Hasegawa et al. 2017, PMC5382592, among them).
  assert.ok(hipForward > 45 && hipForward < 68, `${hipForward}`);
  // Estimated in two ways, over the skin and over the bones: 80 to 92 mm.
  assert.ok(hipForward - cervicaleForward > 78 && hipForward - cervicaleForward < 98, `${hipForward - cervicaleForward}`);
});

/** The person of a few measures and an age. */
function prepare(anatomy: IAutoMovieHumanBodyAnatomy, ageYears?: number): IHumanBodyDefinition {
  const person: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE.averageMan.params;
  return humanBodyAnatomyPrepare({ ...person, body: { anatomy, ...(ageYears === undefined ? {} : { ageYears }) } });
}

/** Percent of fat that Deurenberg et al. 1991 give a person of this mass. */
function fat(mass: number, age: number, sex: AutoMovieHumanSex): number {
  return 1.2 * mass / ((STATURE / 1000) * (STATURE / 1000)) + 0.23 * age - (sex === "male" ? 10.8 : 0) - 5.4;
}
