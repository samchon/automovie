import type { IAutoMovieHumanParameters } from "@automovie/interface";
import type { IAutoMovieRenderDrawSubject } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../internal/test/people/HUMAN_TEST_PEOPLE";
import { subjects as portraitSubjects } from "../internal/test/people/portraitSubjects";
import { HUMAN_CAPTURE_PEOPLE } from "./capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_CAST } from "./capture/people/HUMAN_CAST";
import { createHumanCommissionedSubject } from "./createHumanCommissionedSubject";
import { subjects } from "./subjects";

/** The skin loader refuses any place but the capture host, so its own message tells that it was called. */
const LOADER: RegExp = /requires the local capture host/u;

/** Ask for a person by measures, with one direct request of a region, in every matrix there is. */
function request(parameters: IAutoMovieHumanParameters): [string, IAutoMovieRenderDrawSubject][] {
  const survey = [{ poses: ["neutral"], of: ["hand"], from: ["front"] }];
  return [
    ...Object.entries(subjects({ human: parameters, survey })),
    ...(["portrait", "head"] as const).map((pose): [string, IAutoMovieRenderDrawSubject] =>
      [`human@${pose}`, createHumanCommissionedSubject("human", pose, { shape: "human", parameters })]),
  ];
}

async function expectEach(asked: readonly [string, IAutoMovieRenderDrawSubject][], reason: RegExp): Promise<void> {
  assert.ok(asked.length > 0);
  for (const [name, subject] of asked) await assert.rejects(async () => subject.create(), reason, name);
}

function aged(ageYears: number | undefined): IAutoMovieHumanParameters {
  const { parameters } = HUMAN_CAPTURE_PEOPLE["f-finished"]!;
  const body: IAutoMovieHumanParameters["body"] = { ...parameters.body };
  delete body.ageYears;
  return { ...parameters, body: ageYears === undefined ? body : { ...body, ageYears } };
}

test("measures that a request brings are drawn from a stated age of 18 on, in every matrix", async (): Promise<void> => {
  await expectEach(request(aged(17)), /human\S* is not drawn: the stated age is 17,/u);
  await expectEach(request(aged(undefined)), /human\S* is not drawn: no age is stated,/u);
  await expectEach(request(aged(18)), LOADER);
});

test("no matrix draws a child, whether or not its age is stated", async (): Promise<void> => {
  await expectEach(request(HUMAN_TEST_PEOPLE.child.params), /no age is stated/u);
  const minors = Object.values(HUMAN_CAST).filter(({ parameters }) => parameters.body.ageYears! < 18);
  assert.equal(minors.length, 4);
  for (const { parameters } of minors) await expectEach(request(parameters), /the stated age is \d+,/u);
  // To be listed as an adult does not outweigh a stated age.
  const listed = createHumanCommissionedSubject("listed", "head", { shape: "listed", adult: true, parameters: aged(17) });
  await expectEach([["listed", listed]], /the stated age is 17,/u);
});

test("the listed adults are drawn although their sources state no age", async (): Promise<void> => {
  await expectEach([...Object.entries(subjects()), ...Object.entries(portraitSubjects())], LOADER);
});
