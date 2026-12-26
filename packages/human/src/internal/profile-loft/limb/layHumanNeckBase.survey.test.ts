import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanTrunk } from "./IHumanTrunk";
import { layHumanTrunk } from "./layHumanTrunk";

interface ISurvey {
  readonly people: number;
  /** Mean breadth of the neck base and its deviation, in millimetres. */
  readonly breadth: readonly [mean: number, deviation: number];
  /** Mean girth of the neck base, in millimetres. */
  readonly girth: number;
}

/**
 * Surveys that print both the breadth and the girth of the neck base.
 *
 * Neither prints the way of its tape in full. A tape down to the front neck point is longer than
 * the plane one of this package, so for the plane one the breadth would be a greater share.
 *
 * @reference Yu and Kim (2020), "Body shape classification of Korean middle-aged women using 3D anthropometry", Fashion and Textiles 7:35, Table 3. It calls the breadth that of the neck. Its size next to the girth of the base leaves the side neck points.
 * @reference Hsiao, Bradtmiller and Whitestone (2003), "Sizing and fit of fall-protection harnesses", Ergonomics 46, Tables 1 and 2.
 */
const SURVEYS: Readonly<Record<"averageWoman" | "averageMan", readonly ISurvey[]>> = {
  averageWoman: [
    { people: 302, breadth: [120.7, 5.7], girth: 380 },
    { people: 26, breadth: [133, 9], girth: 371 },
  ],
  averageMan: [{ people: 72, breadth: [146, 11], girth: 425 }],
};

// This checks the form and not a person: nobody can state the breadth of the neck base, so the form alone decides it.
test.each(["averageWoman", "averageMan"] as const)("gives the %s a neck base as broad for its girth as the surveys", (name): void => {
  const params: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE[name].params;
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const { neck: { at }, form, way }: IHumanTrunk = layHumanTrunk(humanCanonicalJointsOf(params), body);
  const place = (level: IHumanLimbForm.Level): number => form.stations.find((station) => station.level === level)!.place - (way.length - 2);
  const side: number = place("sideNeck");
  const breadth: number = 2 * Math.max(...Array.from({ length: 61 }, (_, i) => at(side, 3 * i - 90)[0]));
  // The average person is the mean of a population, which a survey knows to two standard errors.
  const ends: number[] = SURVEYS[name].flatMap(({ people, breadth: [mean, deviation], girth }) =>
    [-2, 2].map((errors) => (mean + errors * deviation / Math.sqrt(people)) / girth * body.neckBaseCircumference));
  const [least, most]: [number, number] = [Math.min(...ends), Math.max(...ends)];
  const [back, notch]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [at(place("cervicale"), -90), at(place("suprasternale"), 90)];
  assert.ok(breadth >= least && breadth <= most, [
    `${breadth.toFixed(1)} mm across instead of ${least.toFixed(1)} to ${most.toFixed(1)}, base ${body.neckBaseCircumference.toFixed(1)} and neck ${body.neckCircumference.toFixed(1)} round`,
    `cervicale to notch ${(notch[2] - back[2]).toFixed(1)}`,
    `section from the back to the front ${[-90, -60, -30, 0, 30, 60, 90].map((turn) => at(side, turn).map((one) => one.toFixed(0)).join("/")).join(" ")}`,
  ].join("\n"));
});
