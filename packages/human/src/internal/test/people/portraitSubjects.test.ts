import type { IAutoMovieRenderDrawSubject } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { subjects as shapeSubjects } from "../../../executable/shapeSubjects";
import { HUMAN_TEST_PEOPLE } from "./HUMAN_TEST_PEOPLE";
import { subjects } from "./portraitSubjects";

test("the portrait host offers the original adults separately from the numerical child", (): void => {
  const offered: Readonly<Record<string, IAutoMovieRenderDrawSubject>> = subjects();
  for (const name of Object.keys(HUMAN_TEST_PEOPLE))
    for (const subject of [name, `${name}@head`, `${name}.shape@head`, `${name}.shape@mannequin`])
      assert.equal(Object.hasOwn(offered, subject), name !== "child", subject);
  assert.equal(Object.hasOwn(offered, "human.shape"), false);
});

test("f1 is offered by her head alone", (): void => {
  assert.deepEqual(Object.keys(subjects()).filter((name) => name.startsWith("f1")).sort(), ["f1.shape@head", "f1@head"]);
});

test("the original adults have distinct skull, neck, shoulder and posed edge inspections", (): void => {
  const offered = subjects();
  for (const name of Object.keys(HUMAN_TEST_PEOPLE))
    for (const region of ["skull.beforeSeat", "skull", "neck", "neck.lined", "neck.sealed", "arm", "shoulder", "edges@head", "edges@mannequin"]) {
      const id: string = `${name}.shape.${region}`;
      assert.equal(Object.hasOwn(offered, id), name !== "child", id);
    }
  const person = HUMAN_TEST_PEOPLE.averageMan.params;
  assert.throws(() => shapeSubjects({ ...person, body: { ...person.body, ageYears: 17 } }), /requires an adult/u);
});

test("the cast portraits exclude measurement-only records", (): void => {
  const offered: Readonly<Record<string, IAutoMovieRenderDrawSubject>> = subjects();
  for (const [name, { parameters }] of Object.entries(HUMAN_CAST)) {
    const age: number | undefined = parameters.body.ageYears;
    for (const subject of [`${name}@head`, `${name}.shape@head`, `${name}.shape@mannequin`])
      assert.equal(Object.hasOwn(offered, subject), Object.hasOwn(offered, name), subject);
    if (Object.hasOwn(offered, name)) assert.ok(age !== undefined && age >= 18, name);
    else assert.ok(age === undefined || age < 18, name);
  }
  assert.ok(offered.mira && offered.tomas);
});
