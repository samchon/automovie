import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../generation/anatomy/AutoMovieHumanParameters";
import { AutoMovieHumanPreparedSkin } from "../skeleton/skin/AutoMovieHumanPreparedSkin";
import { HUMAN_CAPTURE_PEOPLE } from "./capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_CAPTURE_POSES } from "./capture/HUMAN_CAPTURE_POSES";
import { bareHumanParameters } from "./capture/bareHumanParameters";
import { readHumanCommission } from "./capture/readHumanCommission";
import { subjects } from "./subjects";

/** One of the drawn people as a commission, who states an age. */
function commission(name: string, ageYears?: number): { readonly human: IAutoMovieHumanParameters } {
  const { parameters } = HUMAN_CAPTURE_PEOPLE[name]!;
  const { ageYears: _age, ...body } = parameters.body;
  return { human: { ...parameters, body: ageYears === undefined ? body : { ...body, ageYears } } };
}

test("a commission that states no adult age is refused before any subject is offered", (): void => {
  for (const age of [undefined, 0, 8, 17])
    assert.throws(() => subjects(commission("f-average", age)), /state an adult age/u, String(age));
  // ageYears is an int64 in completed years, so fractional minor ages are refused at decode before offering subjects.
  assert.throws(() => subjects(commission("f-average", 17.9)), /Invalid capture parameters/u, "17.9");
  assert.ok(Object.hasOwn(subjects(commission("f-average", 18)), "human.shape@mannequin"));
});

test("the clothed style subject shares the finished adult and respects commissioned names", (): void => {
  const offered = subjects();
  assert.ok(Object.hasOwn(offered, "style-outfit"));
  assert.equal(offered["style-outfit"], offered["f-finished@style-outfit"]);
  const commissioned = subjects(commission("m-average", 30));
  assert.ok(Object.hasOwn(commissioned, "human@style-outfit"));
  assert.equal(Object.hasOwn(commissioned, "style-outfit"), false);
  assert.equal(Object.hasOwn(commissioned, "f-finished@style-outfit"), false);
});

test("every person names a shape without appearance that prepares the same skin", (): void => {
  function identity(shape: string, parameters: IAutoMovieHumanParameters): string {
    return AutoMovieHumanPreparedSkin.specIdentity({
      revision: shape, parameters, contact: true,
    });
  }
  for (const [name, { shape, parameters }] of Object.entries(HUMAN_CAPTURE_PEOPLE)) {
    const off = HUMAN_CAPTURE_PEOPLE[shape];
    assert.ok(off !== undefined, name);
    assert.equal(off.parameters.appearance, undefined);
    assert.equal(off.parameters.pigmentation, undefined);
    assert.equal(identity(shape, bareHumanParameters(parameters)), identity(shape, off.parameters));
  }
  const finished: Readonly<IAutoMovieHumanParameters> = HUMAN_CAPTURE_PEOPLE["f-finished"]!.parameters;
  assert.ok(finished.appearance !== undefined && finished.pigmentation !== undefined);
  assert.notEqual(identity("f-average", finished), identity("f-average", bareHumanParameters(finished)));
  // Leaving the appearance out never edits the person.
  assert.ok(finished.appearance !== undefined && finished.pigmentation !== undefined);
});

test("a readable commission keeps its schema finding on both subjects and an impossible one keeps its cause", () => {
  const { human } = commission("f-average", 30);
  const saved = AutoMovieHumanParameters.admit(human);
  assert.ok(saved.success);
  const input = { ...JSON.parse(saved.value.identity), schema: -1 };
  const people = readHumanCommission(input);
  const offered = subjects({ human: input });
  assert.equal(Object.keys(offered).length, 2 * HUMAN_CAPTURE_POSES.length);
  for (const name of ["human", "human.shape"] as const) {
    for (const pose of HUMAN_CAPTURE_POSES) assert.ok(Object.hasOwn(offered, `${name}@${pose}`));
    assert.deepEqual(people[name].findings?.map(({ path, severity }) => [path, severity]), [["$.schema", "error"]]);
    assert.equal(people[name].parameters.body.ageYears, 30);
  }
  const failed = AutoMovieHumanParameters.decode("null", "auto");
  assert.equal(failed.value, null);
  assert.throws(() => subjects({ human: null }), (error: Error) => {
    assert.deepEqual(error.cause, failed);
    return true;
  });
});

test("an explicit person is offered finished and bare in every pose", (): void => {
  const offered: string[] = Object.keys(subjects(commission("f-finished", 30)));
  assert.deepEqual(offered, ["human", "human.shape"].flatMap(
    (name: string): string[] => HUMAN_CAPTURE_POSES.map((pose): string => `${name}@${pose}`),
  ));
});
