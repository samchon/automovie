import { AutoMovieGeometryIllinois, AutoMovieGeometrySolidVector } from "@automovie/geometry";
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
  /** What its breadth is for the ring through cervicale and suprasternale. */
  readonly bound: "least" | "most";
}

/**
 * Surveys that print both the breadth and the girth of the neck base.
 *
 * Neither prints the way of its tape in full. An ellipse of the breadth and the girth of the
 * harness survey is 102 mm deep on women and 124 on men, while Robbins (1983, UMTRI-83-53-2) has
 * 108.4 mm from cervicale to suprasternale on the small woman and 138.0 on the midsize man. So its
 * ring is shallower than the one through these points, and of two rings of one girth the shallower
 * is the broader. Its breadth is the most that ours may have. That of the other survey leaves 121
 * mm to women, deeper than the points of the average woman, so it is the least. For either sex the
 * ring is also no narrower than the ellipse of its girth through both points.
 *
 * @reference Yu and Kim (2020), "Body shape classification of Korean middle-aged women using 3D anthropometry", Fashion and Textiles 7:35, Table 3. It calls the breadth that of the neck. Its size next to the girth of the base leaves the side neck points.
 * @reference Hsiao, Bradtmiller and Whitestone (2003), "Sizing and fit of fall-protection harnesses", Ergonomics 46, Tables 1 and 2.
 */
const SURVEYS: Readonly<Record<"averageWoman" | "averageMan", readonly ISurvey[]>> = {
  averageWoman: [
    { people: 302, breadth: [120.7, 5.7], girth: 380, bound: "least" },
    { people: 26, breadth: [133, 9], girth: 371, bound: "most" },
  ],
  averageMan: [{ people: 72, breadth: [146, 11], girth: 425, bound: "most" }],
};

/** The final skin's budget for a length, in millimetres. */
const BUDGET: number = 2;
/** Way round an ellipse of two axes, by Ramanujan's first formula. */
const roundOf = (a: number, b: number): number => Math.PI / 2 * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));

// This checks the form and not a person: nobody can state the breadth of the neck base, so the form alone decides it.
test.each(["averageWoman", "averageMan"] as const)("gives the %s a neck base as broad for its girth as the surveys", (name): void => {
  const params: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE[name].params;
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const { neck: { at }, form, way }: IHumanTrunk = layHumanTrunk(humanCanonicalJointsOf(params), body);
  const place = (level: IHumanLimbForm.Level): number => form.stations.find((station) => station.level === level || station.also === level)!.place - (way.length - 2);
  const side: number = place("sideNeck");
  const breadth: number = 2 * Math.max(...Array.from({ length: 61 }, (_, i) => at(side, 3 * i - 90)[0]));
  const [back, notch]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [at(place("cervicale"), -90), at(place("suprasternale"), 90)];
  const own: number | null = AutoMovieGeometryIllinois.root(
    (across) => roundOf(across, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(notch, back))) - body.neckBaseCircumference, 0, body.neckBaseCircumference / 2, 0.01, 40);
  assert.ok(own !== null);
  // The average person is the mean of a population, which a survey knows to two standard errors.
  const end = (side: ISurvey["bound"], errors: -2 | 2): number[] => SURVEYS[name].flatMap(({ people, breadth: [mean, deviation], girth, bound }) =>
    (bound === side ? [(mean + errors * deviation / Math.sqrt(people)) / girth * body.neckBaseCircumference] : []));
  const [least, most]: [number, number] = [Math.max(own - BUDGET, ...end("least", -2)), Math.min(...end("most", 2))];
  assert.ok(breadth >= least && breadth <= most, [
    `${breadth.toFixed(1)} mm across instead of ${least.toFixed(1)} to ${most.toFixed(1)}, base ${body.neckBaseCircumference.toFixed(1)} and neck ${body.neckCircumference.toFixed(1)} round`,
    `cervicale to notch ${(notch[2] - back[2]).toFixed(1)}`,
    `section from the back to the front ${[-90, -60, -30, 0, 30, 60, 90].map((turn) => at(side, turn).map((one) => one.toFixed(0)).join("/")).join(" ")}`,
  ].join("\n"));
});
