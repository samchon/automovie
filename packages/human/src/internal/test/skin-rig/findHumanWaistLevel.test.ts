import assert from "node:assert/strict";
import { test } from "vitest";

import { findHumanWaistLevel } from "./findHumanWaistLevel";

const STATED = { underbustCircumference: 770, waistCircumference: 672, waistHeight: 1050 } as const;
const [CREST, RIB]: readonly [number, number] = [980, 1190];

test("the waist lies where the trunk is narrowest between the bones", (): void => {
  const { height, marked } = findHumanWaistLevel((y) => 672 + 0.01 * (y - 1063) * (y - 1063), CREST, RIB, STATED, 0);
  assert.ok(marked && Math.abs(height - 1063) < 0.5, `${height}`);
});

test("a trunk that narrows on past the ribs has its waist in the middle between the bones", (): void => {
  assert.equal(findHumanWaistLevel((y) => 2000 - y, CREST, RIB, STATED, 0).height, (CREST + RIB) / 2);
});

test("a waist no shorter than the ribs is taken at its stated height over the ground", (): void => {
  const { height, marked } = findHumanWaistLevel((y) => 2000 - y, CREST, RIB, { ...STATED, waistCircumference: 800 }, 3);
  assert.deepEqual([height, marked], [1053, false]);
});
