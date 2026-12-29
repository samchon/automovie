import assert from "node:assert/strict";

import type { IAutoMovieHumanError, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_TAPE_LAW } from "./HUMAN_TAPE_LAW";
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

test("Recheck interacting measure laws after later edits and retain narrow feasible spans", (): void => {
  const given = { body: { anatomy: { waistBreadth: 100, waistDepth: 100 } } };
  const predict = () => ({ body: { anatomy: { waistBreadth: 200, waistDepth: 200 } } });
  const fields = ["waistBreadth", "waistDepth"].map((key) => ["body", "anatomy", key]);
  let visits = 0;
  const paired = settleHumanMeasures(given, [
    { fields, judge: ({ body: { anatomy: a } }) => a.waistBreadth <= a.waistDepth ? null : "Depth below breadth" },
    { fields: [fields[0]!], judge: ({ body }) => body.anatomy.waistBreadth >= 110 ? null : "Breadth below 110" },
    { fields: [["head", "height"]], judge: () => { ++visits; return null; } },
  ], predict);
  assert.equal(visits, 1);
  const { waistBreadth, waistDepth } = paired.measures.body.anatomy;
  assert.ok(waistBreadth >= 110 && waistDepth >= waistBreadth);
  const narrow = settleHumanMeasures(given, [{
    fields,
    judge: ({ body }) => Object.values(body.anatomy).every((x) => x >= 101 && x <= 102) ? null : "Outside interval",
  }], predict);
  for (const value of Object.values(narrow.measures.body.anatomy))
    assert.ok(value >= 101 && value < 101.01);
});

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
  // Four fifths of the way carry the breadth to 500 mm, and the depth past it, within 0.01 mm skin tolerance.
  assert.ok(anatomy.waistBreadth! >= 500 && anatomy.waistBreadth! <= 500 + 0.01, `${anatomy.waistBreadth}`);
  assert.ok(anatomy.waistDepth! >= 520 && anatomy.waistDepth! <= 520 + 0.01, `${anatomy.waistDepth}`);
  assert.equal("highHipCircumference" in anatomy, false);
  assert.deepEqual(paths(findings), [
    "$.body.anatomy.waistBreadth", "$.body.anatomy.waistDepth", "$.body.anatomy.highHipCircumference",
  ]);
  assert.ok(findings[2]!.reason.endsWith("The person is drawn without this measure."));
});

test("multi-measure blend stops at 0.01 mm in at most 12 judge calls inside its bracket", (): void => {
  type IBody = Pick<IAutoMovieHumanParameters, "body">;
  const given: IBody = { body: { anatomy: { waistBreadth: 100, waistDepth: 200 } } };
  const predicted: IBody = { body: { anatomy: { waistBreadth: 600, waistDepth: 600 } } };
  let blendCalls: number = 0;
  // Threshold lies at share = 0.02 (inside the first coarse step 1/32), so blend runs 1 coarse step + bisection.
  const law: IHumanMeasureLaw<IBody> = {
    fields: ["waistBreadth", "waistDepth"].map((key: string): string[] => ["body", "anatomy", key]),
    judge: ({ body: { anatomy } }: IBody): string | null => {
      if (anatomy.waistBreadth !== 100 && anatomy.waistDepth !== 200) ++blendCalls;
      return anatomy.waistBreadth! >= 110 && anatomy.waistDepth! >= 208 ? null : "Both calipers must rise together";
    },
  };
  const { measures: { body: { anatomy } } } = settleHumanMeasures(given, [law], () => predicted);
  assert.ok(anatomy.waistBreadth! >= 110 && anatomy.waistBreadth! <= 110 + 0.01, `${anatomy.waistBreadth}`);
  assert.ok(anatomy.waistDepth! >= 208 && anatomy.waistDepth! <= 208 + 0.01, `${anatomy.waistDepth}`);
  // 1 coarse pass at 1/32 (15.625 mm) + 11 halvings to 0.01 mm = 12 judge calls (vs 29 at 1e-7 mm).
  assert.ok(blendCalls <= 12, `${blendCalls} blend judge calls`);
});

test("leaves a contradiction that the predicted measures have as well", (): void => {
  const given: Pick<IAutoMovieHumanParameters, "body"> = { body: { anatomy: { waistBreadth: 100 } } };
  const { measures, findings } = settleHumanMeasures(
    given, [{ fields: [["body", "anatomy", "waistBreadth"]], judge: (): string => "Never" }], () => given,
  );
  assert.deepEqual(measures, given);
  assert.deepEqual(findings, []);
});


test("a nearer move inside the last step wins in either field order", (): void => {
  type IBody = Pick<IAutoMovieHumanParameters, "body">;
  const given: IBody = { body: { anatomy: { waistBreadth: 100, waistDepth: 100 } } };
  for (const first of ["waistBreadth", "waistDepth"] as const) {
    const second = first === "waistBreadth" ? "waistDepth" : "waistBreadth";
    for (const count of [1, 2]) {
      let trials: number = 0;
      const law: IHumanMeasureLaw<IBody> = {
        fields: [first, second].slice(0, count).map((key) => ["body", "anatomy", key]),
        judge: ({ body: { anatomy } }) => {
          ++trials;
          return anatomy.waistBreadth! >= 100.0074 || anatomy.waistDepth! >= 100.00625
            ? null : "A caliper must increase.";
        },
      };
      const { measures, findings } = settleHumanMeasures(given, [law], () => assert.fail());
      const key = count === 1 ? first : "waistDepth";
      const target: number = key === "waistDepth" ? 100.00625 : 100.0074;
      const moved: number = measures.body.anatomy[key]!;
      assert.deepEqual(paths(findings), ["$.body.anatomy." + key]);
      assert.ok(moved >= target && moved - target <= 1e-4);
      // The first direction tries at most 44 scales. The next field needs
      // at most two trials per sign and four halvings before the old best.
      assert.ok(trials <= 2 + 44 + 2 + 4 + (count - 1) * 8, String(trials));
    }
  }
});

test("the hip tape law changes only one of the contradictory measures", (): void => {
  const person: IAutoMovieHumanParameters = structuredClone(HUMAN_TEST_PEOPLE.averageMan.params);
  person.body.anatomy = { hipBreadth: 330, hipCircumference: 660 };
  const { findings, measures } = settleHumanMeasures(person, [HUMAN_TAPE_LAW], () => assert.fail());
  const { hipBreadth, hipCircumference } = measures.body.anatomy;
  assert.ok(hipCircumference! > 2 * hipBreadth!);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]!.severity, "warning");
  assert.equal(measures.head, person.head);
});
