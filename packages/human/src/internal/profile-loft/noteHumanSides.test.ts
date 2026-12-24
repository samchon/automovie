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

test("sides that single precision tells apart are named, and rounding is not", (): void => {
  const named = (length: number): string[] => {
    const parameters: ReturnType<typeof createHumanParameterExample> = createHumanParameterExample();
    parameters.head.earPair = {
      left: { length: 64, breadth: 28, protrusion: 18 },
      right: { length, breadth: 28, protrusion: 18 },
    };
    return noteHumanSides(parameters).map(({ node }) => node).filter((node) => node.startsWith("head.earPair"));
  };
  // Single precision steps by 2^-17 from 64 on.
  assert.deepEqual(named(64 + 1e-13), []);
  assert.deepEqual(named(64 + 1 / 0x20000), []);
  assert.deepEqual(named(64 + 2 / 0x20000), ["head.earPair.length"]);
});
