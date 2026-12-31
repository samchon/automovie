import assert from "node:assert/strict";

import type { IAutoMovieHumanHeadIdentity, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { estimateHumanMeasures } from "../../measure-estimate/estimateHumanMeasures";
import { readHumanMeasures } from "../../measure-estimate/readHumanMeasures";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_HEAD_ANATOMY_FACE } from "./HUMAN_HEAD_ANATOMY_FACE";
import { estimateHumanHeadProfile } from "./estimateHumanHeadProfile";
import { humanHeadAnatomyResolve } from "./humanHeadAnatomyResolve";

test.each(["female", "male"] as const)("the unstated %s jaw agrees with the survey centre and yields to a measurement", (sex) => {
  const { stature: [stature], faceWidth: [faceWidth] } = HUMAN_MEASURE_TABLE[sex];
  const body = { anatomy: { sex, stature } };
  const reference = humanHeadAnatomyResolve({
    body: { ...body, ageYears: 35 }, head: { faceWidth: sex === "female" ? 125.2 : 133.4 },
  } as IAutoMovieHumanParameters);
  const typical = humanHeadAnatomyResolve({ body, head: { faceWidth } } as IAutoMovieHumanParameters);
  assert.equal(reference.mandibularWidth, sex === "female" ? 106 : 111.5);
  assert.equal(typical.mandibularWidth, reference.mandibularWidth);
  const stated = reference.mandibularWidth + 4;
  assert.equal(humanHeadAnatomyResolve({
    body, head: { faceWidth, mandibularWidth: stated },
  } as IAutoMovieHumanParameters).mandibularWidth, stated);
});

/**
 * Independent adult head sample, ANSUR 1988. H7 and H3 report the
 * same 2,208 women and 1,774 men. Convert the centimetres to mm.
 * The two estimates must be plausible individual widths in that
 * sample, within one observed SD. Neither predicts its exact mean.
 *
 * @reference [Gordon et al., pp. 473 and 481](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=485)
 */
test.each([
  ["female", 135.7, 108.3, 7.1],
  ["male", 143.3, 118.9, 7.9],
] as const)("the %s jaw at the ANSUR mean face breadth fits the independent head survey", (sex, faceWidth, width, sd) => {
  const { stature: [stature] } = HUMAN_MEASURE_TABLE[sex];
  for (const ageYears of [undefined, 35]) {
    const body = { anatomy: { sex, stature }, ageYears };
    const read = (head: { faceWidth: number; mandibularWidth?: number }) =>
      humanHeadAnatomyResolve({ body, head } as IAutoMovieHumanParameters).mandibularWidth;
    const fitted = read({ faceWidth });
    assert.ok(Math.abs(fitted - width) < sd, JSON.stringify({ ageYears, fitted, width, sd }));
    assert.equal(read({ faceWidth, mandibularWidth: width }), width);
  }
});

test("uses observed adult breadth, never a predicted face or a length alone as breadth", () => {
  const measured = { length: 186.1, cephalicIndex: 100 * 150.6 / 186.1 };
  for (const years of [undefined, 24, 50]) assert.deepEqual(estimateHumanHeadProfile(measured, years, 0), {});
  for (const years of [25, 49]) {
    const profile = estimateHumanHeadProfile(measured, years, 0);
    assert.ok(Math.abs(profile.faceWidth! - (125.2 + 0.77 * 7.8)) < 1e-10);
    assert.ok(Math.abs(profile.mandibularWidth! - (106 + 0.33 * 5.7)) < 1e-10);
    assert.ok(Math.abs(profile.minimumFrontalWidth! - (102.9 + 0.41 * 5.8)) < 1e-10);
    assert.equal(profile.faceHeight, 112.3);
  }
  assert.equal(estimateHumanHeadProfile({ length: 195 }, 30, 1).faceWidth, undefined);
  assert.equal(estimateHumanHeadProfile({ cephalicIndex: 80 }, 30, 1).faceWidth, undefined);
  // In men breadth did not predict the jaw. One SD more in breadth
  // with mean length changes the face but leaves the jaw at its mean.
  const male = estimateHumanHeadProfile({ length: 195, cephalicIndex: 100 * 155.5 / 195 }, 30, 1);
  assert.ok(Math.abs(male.faceWidth! - (133.4 + 0.51 * 6.4)) < 1e-10);
  assert.equal(male.mandibularWidth, 111.5);
  const face = estimateHumanHeadProfile({ faceWidth: 139.8 }, 30, 1);
  assert.ok(Math.abs(face.mandibularWidth! - (111.5 + 0.37 * 6.2)) < 1e-10);
  assert.ok(Math.abs(face.faceHeight! - (120.3 + 0.22 * 5.4)) < 1e-10);
  assert.equal(face.minimumFrontalWidth, undefined);
});

test.each([4, 8])("only stated ages in the adult sample read jaw predictors over %i edits", (count) => {
  let reads = 0;
  const sample = {
    get faceWidth() {
      ++reads;
      return 131.3;
    },
  };
  const expected = 106 + 0.40 * (131.3 - 125.2) * 5.7 / 7.8;
  for (let i = 0; i < count; ++i) {
    const age = i % 2 ? 25 : 49;
    const within = estimateHumanHeadProfile(sample, age, 0);
    assert.ok(Math.abs(within.mandibularWidth! - expected) < 1e-10);
    const before = reads;
    for (const outside of [24.999, 49.001, undefined, Infinity, NaN])
      assert.deepEqual(estimateHumanHeadProfile(sample, outside, 0), {});
    assert.equal(reads, before);
    assert.deepEqual(estimateHumanHeadProfile(sample, age, 0), within);
    for (const years of [age, 24, 50, undefined])
      assert.equal(estimateHumanHeadProfile({ faceWidth: 131.3, mandibularWidth: 101 }, years, 0).mandibularWidth, undefined);
  }
});

test("keeps independent length predictions when breadth or its fitted value overflows", () => {
  const length = Number.MAX_VALUE;
  const own = estimateHumanHeadProfile({ length }, 30, 0);
  assert.deepEqual(estimateHumanHeadProfile({ length, cephalicIndex: 200 }, 30, 0), own);
  const broad = estimateHumanHeadProfile({ length, cephalicIndex: 100 }, 30, 0);
  assert.equal(broad.faceWidth, undefined);
  assert.equal(broad.faceHeight, own.faceHeight);
  assert.ok(broad.mandibularWidth! > 0 && broad.mandibularWidth! < Infinity);
});

/** Mean stature and breadths of the face and the jaw in centimetres by age, girls then boys (PMC13796033, tables 2 and 4). */
const GROWTH = {
  female: { 3: [96.92, 10.86, 8.65], 4: [104.11, 11.07, 8.86], 8: [129.97, 11.83, 9.45], 12: [155.77, 12.6, 9.92], 18: [167.74, 13.19, 10.29] },
  male: { 3: [97.81, 11.1, 8.85], 4: [104.92, 11.29, 9.06], 8: [131.33, 12.11, 9.66], 12: [154.91, 12.86, 10.19], 18: [180.74, 13.9, 10.79] },
} as const;

test.each((["female", "male"] as const).flatMap((sex) => ([3, 4, 8, 12, 18] as const).map((years) => [sex, years] as const)))(
  "the jaw of the mean %s of %i years is as broad as it was measured", (sex: "female" | "male", years: 3 | 4 | 8 | 12 | 18): void => {
    const [stature, face, jaw]: number[] = GROWTH[sex][years].map((value, i) => value / GROWTH[sex][18][i]!);
    const { stature: [tall], faceWidth: [broad] } = HUMAN_MEASURE_TABLE[sex];
    const { mandibularWidth }: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve({
      body: { anatomy: { sex, stature: stature! * tall! } }, head: { faceWidth: face! * broad! },
    } as IAutoMovieHumanParameters);
    const drawn: number = mandibularWidth / HUMAN_HEAD_ANATOMY_FACE.mandibularWidth.mean[sex === "female" ? 0 : 1];
    // Means of about 80 people with a spread of 3.5 % are known to 0.4 %, and four of them enter here. Twice their joint error is 1.5 %.
    assert.ok(Math.abs(drawn - jaw!) < 0.015, `${drawn.toFixed(3)} of the adult breadth, measured ${jaw!.toFixed(3)}`);
  });

test("the jaw keeps its share of the face from a child to an adult", (): void => {
  const share = (params: IAutoMovieHumanParameters): number => {
    const { mandibularWidth: _stated, ...head } = params.head;
    const { mandibularWidth, faceWidth }: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve({ ...params, head } as IAutoMovieHumanParameters);
    return mandibularWidth / faceWidth;
  };
  const [woman, man]: number[] = [HUMAN_TEST_PEOPLE.averageWoman.params, HUMAN_TEST_PEOPLE.averageMan.params].map((params) => share(params));
  const people = { averageWoman: HUMAN_TEST_PEOPLE.averageWoman.params, averageMan: HUMAN_TEST_PEOPLE.averageMan.params,
    child: HUMAN_TEST_PEOPLE.child.params, eli: HUMAN_CAST.eli!.parameters, alex: HUMAN_CAST.alex!.parameters };
  const read = Object.entries(people).map(([name, params]) => ({ name, of: share(params) / (params.body.anatomy.sex === "male" ? man! : woman!) }));
  // In the survey of growth the share lies between that of the adults and 3.5 % over it. Among adults it spreads by 5.2 %.
  assert.ok(read.every(({ of }) => of > 1 - 0.052 && of < 1.035 + 0.052), read.map(({ name, of }) => `${name} ${of.toFixed(3)}`).join(", "));
});

test.each(["averageWoman", "averageMan"] as const)("Skip unrelated body estimation on fully supplied heads — %s after restoring a missing observation", (name) => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const body = humanBodyAnatomyResolve(params);
  const measured = { length: 184, cephalicIndex: 78, circumference: 540, faceWidth: 134 };
  const read = (head: Partial<typeof measured>) => {
    const input = { ...params, head } as IAutoMovieHumanParameters;
    const survey = estimateHumanMeasures(
      { ...readHumanMeasures(input), stature: body.stature },
      body.sex,
      params.body.ageYears,
    );
    const result = humanHeadAnatomyResolve(input, body);
    assert.equal(result.length, survey.headLength.value);
    assert.equal(result.circumference, survey.headCircumference.value);
    assert.equal(result.cephalicIndex, head.cephalicIndex ?? 100 * survey.headBreadth.value / survey.headLength.value);
    assert.equal(result.faceWidth, measured.faceWidth);
    return result;
  };
  const initial = read(measured);
  read({ faceWidth: measured.faceWidth });
  read({ ...measured, circumference: 0 });
  read({ ...measured, length: Infinity });
  assert.deepEqual(read(measured), initial);
});

test.each([4, 8])("Skip unrelated body estimation on fully supplied heads — a fully measured head needs no further body survey across %i edits", (count) => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const body = humanBodyAnatomyResolve(params);
  let surveys = 0;
  const observed = {
    ...params.body,
    get anatomy() {
      ++surveys;
      return params.body.anatomy;
    },
  };
  for (let i = 0; i < count; ++i) {
    const head = { ...params.head, length: 180 + i, cephalicIndex: 76, circumference: 540 + i, faceWidth: 130 + i };
    const measured = humanHeadAnatomyResolve({ ...params, body: observed, head }, body);
    assert.deepEqual(measured, humanHeadAnatomyResolve({ ...params, head }, body));
    assert.equal(measured.circumference, 540 + i);
  }
  const spent = surveys;
  // The completion path supplies the measurements available before admission.
  const partial = { ...params, head: { length: 185 } } as IAutoMovieHumanParameters;
  const inferred = humanHeadAnatomyResolve({ ...partial, body: observed }, body);
  assert.deepEqual(inferred, humanHeadAnatomyResolve(partial, body));
  assert.ok(surveys > spent && inferred.circumference > 0);
  assert.equal(spent, 0);
});

test.each([4, 8])("Skip unrelated body estimation on fully supplied heads — a complete profile reads predictors only to report discrepancies over %i changes", (count) => {
  let lengths = 0;
  let unused = 0;
  for (let i = 0; i < count; ++i) {
    const observed = {
      get length() {
        ++lengths;
        return 186 + i;
      },
      cephalicIndex: 78, faceWidth: 126, faceHeight: 113, mandibularWidth: 64, minimumFrontalWidth: 102,
    };
    const start = lengths;
    assert.deepEqual(estimateHumanHeadProfile(observed, 35, 0), {});
    unused += lengths - start;
    const before = lengths;
    const notes: NonNullable<Parameters<typeof estimateHumanHeadProfile>[3]> = [];
    assert.deepEqual(estimateHumanHeadProfile(observed, 35, 0, notes), {});
    assert.ok(lengths > before && notes.length > 0);
    const cold: typeof notes = [];
    estimateHumanHeadProfile({ ...observed }, 35, 0, cold);
    assert.deepEqual(notes, cold);
  }
  assert.equal(unused, 0);
});
