import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { noteHumanSides } from "./noteHumanSides";

test("every measure that differs between the sides is named with both values", (): void => {
  const notes: ReturnType<typeof noteHumanSides> = noteHumanSides(createHumanParameterExample());
  assert.deepEqual(notes.map(({ node }) => node), [
    "head.face.eyePair.palpebralFissureLength", "head.face.eyePair.palpebralFissureHeight",
    "head.earPair.length", "head.earPair.breadth", "head.earPair.protrusion",
  ]);
  assert.match(notes[0]!.detail, /29 and not 31/u);
});

test("equal sides need no word", (): void => {
  assert.deepEqual(noteHumanSides(F1_PARAMETERS), []);
});
