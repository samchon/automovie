import type { IAutoMovieRenderDrawSubject } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SHAPE_REGIONS } from "../../../executable/capture/HUMAN_SHAPE_REGIONS";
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
});

test("an explicit shape lists only its own regions on both sides of the coverage boundary", (): void => {
  const person = HUMAN_TEST_PEOPLE.averageMan.params;
  for (const ageYears of [17, 18]) {
    const selected = shapeSubjects({ ...person, body: { ...person.body, ageYears } });
    assert.deepEqual(Object.keys(selected), Object.keys(HUMAN_SHAPE_REGIONS));
  }
});

test("cast portraits require a finish and every cast member keeps both head and mannequin comparisons", (): void => {
  const offered: Readonly<Record<string, IAutoMovieRenderDrawSubject>> = subjects();
  for (const [name, { parameters }] of Object.entries(HUMAN_CAST)) {
    const keys: string[] = Object.keys(offered).filter((id) =>
      id === name || id.startsWith(`${name}@`) || id.startsWith(`${name}.`));
    assert.deepEqual(keys, [
      ...(parameters.appearance === undefined ? [] : [name]),
      `${name}@head`, `${name}.shape@head`, `${name}.shape.edges@head`,
      `${name}.shape@mannequin`, `${name}.shape.edges@mannequin`,
    ], name);
  }
  assert.ok(offered.mira && offered.tomas);
});
