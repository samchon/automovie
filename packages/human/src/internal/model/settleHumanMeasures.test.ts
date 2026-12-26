import assert from "node:assert/strict";

import type { IAutoMovieHumanError, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanMeasureLaw } from "./IHumanMeasureLaw";
import { humanMeasureLaws } from "./humanMeasureLaws";
import { predictHumanMeasures } from "./predictHumanMeasures";
import { settleHumanMeasures } from "./settleHumanMeasures";

function settle(person: IAutoMovieHumanParameters): ReturnType<typeof settleHumanMeasures<IAutoMovieHumanParameters>> {
  return settleHumanMeasures(person, humanMeasureLaws(), predictHumanMeasures);
}

function refusals(person: IAutoMovieHumanParameters): string[] {
  return humanMeasureLaws().flatMap(({ judge }): string | string[] => judge(person) ?? []);
}

test("the laws judge another person anew and the first one as before", (): void => {
  const sound: IAutoMovieHumanParameters = structuredClone(HUMAN_TEST_PEOPLE.averageMan.params);
  const broken: IAutoMovieHumanParameters = structuredClone(sound);
  broken.extremities!.hands!.left.palmLength = broken.extremities!.hands!.left.handLength + 4;
  const laws = humanMeasureLaws();
  const told = (person: IAutoMovieHumanParameters): number =>
    laws.filter(({ judge }): boolean => judge(person) !== null).length;
  assert.deepEqual([sound, broken, sound].map(told), [0, 1, 0]);
});

function paths(findings: readonly IAutoMovieHumanError[]): string[] {
  return findings.map(({ path }): string => path);
}

test("returns measures that agree as they came", (): void => {
  const person: IAutoMovieHumanParameters = structuredClone(HUMAN_TEST_PEOPLE.averageMan.params);
  const { measures, findings } = settle(person);
  assert.equal(measures, person);
  assert.deepEqual(findings, []);
});

test("moves the bridge of a nose to the nearest length that closes its triangle", (): void => {
  const person: IAutoMovieHumanParameters = structuredClone(HUMAN_TEST_PEOPLE.averageMan.params);
  const { height, protrusion } = person.head.face.nose;
  const least: number = Math.abs(height - protrusion);
  person.head.nasalBridgeLength = least - 5;
  const { measures, findings } = settle(person);
  assert.deepEqual(refusals(measures), []);
  assert.deepEqual(paths(findings), ["$.head.nasalBridgeLength"]);
  assert.equal(findings[0]!.severity, "warning");
  assert.equal(findings[0]!.value, least - 5);
  assert.ok(measures.head.nasalBridgeLength! >= least && measures.head.nasalBridgeLength! < least + 0.01);
  assert.ok(findings[0]!.reason.includes(String(measures.head.nasalBridgeLength)));
  assert.equal(person.head.nasalBridgeLength, least - 5);
  assert.deepEqual(measures.head.face, person.head.face);
});

test("ends contradictions of the head, the eye, the tape and one hand of the same person", (): void => {
  const person: IAutoMovieHumanParameters = structuredClone(HUMAN_TEST_PEOPLE.averageMan.params);
  person.body.anatomy.waistBreadth = 300;
  person.body.anatomy.waistDepth = 220;
  person.body.anatomy.waistCircumference = 600;
  person.head.upperLipProtrusion = 20;
  person.head.lowerLipProtrusion = -10;
  person.head.face.eyeGlobe = { left: { irisDiameter: 8, pupilDiameter: 9 }, right: {} };
  const hand: NonNullable<NonNullable<IAutoMovieHumanParameters["extremities"]>["hands"]>["left"] =
    person.extremities!.hands!.left;
  hand.palmLength = hand.handLength + 4;
  const { measures, findings } = settle(person);
  assert.deepEqual(refusals(measures), []);
  const moved: string[] = paths(findings);
  for (const group of ["$.body.anatomy.waist", "$.head.", "$.head.face.eyeGlobe.left.", "$.extremities.hands.left."])
    assert.ok(moved.some((path: string): boolean => path.startsWith(group)), group);
  assert.ok(moved.every((path: string): boolean => !path.startsWith("$.extremities.hands.right.")));
  assert.deepEqual(measures.extremities!.hands!.right, person.extremities!.hands!.right);
});

test("carries all measures of a law toward the prediction where no single one ends the contradiction", (): void => {
  type IBody = Pick<IAutoMovieHumanParameters, "body">;
  const given: IBody = { body: { anatomy: { waistBreadth: 100, waistDepth: 200, highHipCircumference: 900 } } };
  const law: IHumanMeasureLaw<IBody> = {
    fields: ["waistBreadth", "waistDepth", "highHipCircumference"].map((key: string): string[] => ["body", "anatomy", key]),
    judge: ({ body: { anatomy } }: IBody): string | null =>
      anatomy.waistBreadth! >= 500 && anatomy.waistDepth! >= 500 ? null : "The waist is too small",
  };
  const { measures: { body: { anatomy } }, findings } = settleHumanMeasures(
    given, [law], () => ({ body: { anatomy: { waistBreadth: 600, waistDepth: 600 } } }),
  );
  // Four fifths of the way carry the breadth to 500 mm, and the depth past it.
  assert.ok(Math.abs(anatomy.waistBreadth! - 500) < 1e-6);
  assert.ok(Math.abs(anatomy.waistDepth! - 520) < 1e-6);
  assert.equal("highHipCircumference" in anatomy, false);
  assert.deepEqual(paths(findings), [
    "$.body.anatomy.waistBreadth", "$.body.anatomy.waistDepth", "$.body.anatomy.highHipCircumference",
  ]);
  assert.ok(findings[2]!.reason.endsWith("The person is drawn without this measure."));
});

test("leaves a contradiction that the predicted measures have as well", (): void => {
  const given: Pick<IAutoMovieHumanParameters, "body"> = { body: { anatomy: { waistBreadth: 100 } } };
  const { measures, findings } = settleHumanMeasures(
    given, [{ fields: [["body", "anatomy", "waistBreadth"]], judge: (): string => "Never" }], () => given,
  );
  assert.deepEqual(measures, given);
  assert.deepEqual(findings, []);
});
