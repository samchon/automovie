import assert from "node:assert/strict";

import type { IAutoMovieHumanHeadIdentity, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_HEAD_ANATOMY_FACE } from "./HUMAN_HEAD_ANATOMY_FACE";
import { humanHeadAnatomyResolve } from "./humanHeadAnatomyResolve";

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
