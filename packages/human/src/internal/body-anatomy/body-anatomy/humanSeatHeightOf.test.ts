import type { AutoMovieHumanSex, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanBodyDefinition } from "./IHumanBodyDefinition";
import { humanBodyAnatomyPrepare } from "./humanBodyAnatomyPrepare";
import { humanSeatHeightOf } from "./humanSeatHeightOf";

test("a mean adult has the surveyed seat and longer legs lift it", (): void => {
  // Means of the statures and of the inside legs with the ankles of both sexes.
  const seat = (sex: AutoMovieHumanSex, stature: number, crotchHeight: number): number => humanSeatHeightOf(sex, { stature, crotchHeight });
  assert.ok(Math.abs(seat("female", 1629.4, 710.7 + 60.6) - 833.7) < 1e-9);
  assert.ok(Math.abs(seat("male", 1755.8, 770.1 + 67.1) - 887.9) < 1e-9);
  assert.ok(Math.abs(seat("female", 1629.4, 710.7 + 60.6 + 30) - 863.7) < 1e-9);
});

/**
 * Seat of the young, mean and standard deviation in millimetres. The first group had 8 years, the others 10, 14 and 16.
 *
 * @reference Snyder et al. (1977), "Anthropometry of Infants, Children, and Youths to Age 18", UM-HSRI-77-17, p. 353.
 */
test.each([
  ["eli", 629, 38], ["mai", 693, 36], ["alex", 848, 52], ["ada", 810, 40],
] as const)("the default seat of %s lies within one deviation of the surveyed one of that age", (name, mean, deviation): void => {
  const { buttockHeight } = humanBodyAnatomyPrepare(HUMAN_CAST[name]!.parameters).measures;
  assert.ok(Math.abs(buttockHeight - mean) <= deviation, `${buttockHeight.toFixed(1)} mm instead of ${mean} mm with ${deviation} mm`);
});

test("the default seat of everybody in the cast lies above the crotch and the gluteal furrow and below the waist", (): void => {
  const wrong: string[] = Object.entries(HUMAN_CAST).flatMap(([name, { parameters }]) => {
    const { measures, leg, foot }: IHumanBodyDefinition = humanBodyAnatomyPrepare(parameters);
    const { buttockHeight, glutealFurrowHeight, waistHeight } = measures;
    const crotches: number[] = (["left", "right"] as const).map((side) => leg(side).inseam + foot(side).ankle);
    return Math.max(...crotches, glutealFurrowHeight) < buttockHeight && buttockHeight < waistHeight
      ? [] : [`${name}: crotch ${crotches.join(", ")}, furrow ${glutealFurrowHeight}, seat ${buttockHeight}, waist ${waistHeight}`];
  });
  assert.deepEqual(wrong, []);
});

test("a stated seat stands for the default one and changes nothing else", (): void => {
  const { params }: { readonly params: IAutoMovieHumanParameters } = HUMAN_TEST_PEOPLE.averageWoman;
  const stated: IAutoMovieHumanParameters = { ...params, body: { ...params.body, anatomy: { ...params.body.anatomy, buttockHeight: 850 } } };
  const [usual, own] = [params, stated].map((person) => humanBodyAnatomyPrepare(person).measures);
  assert.deepEqual(own, { ...usual!, buttockHeight: 850 });
});
