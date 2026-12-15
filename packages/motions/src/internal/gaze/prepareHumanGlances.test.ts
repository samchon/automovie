import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreRandom } from "@automovie/core";

import { prepareHumanGlances } from "./prepareHumanGlances";
import { readMotionFinding } from "../test/motions/readMotionFinding";

const random = AutoMovieCoreRandom.createRandom(AutoMovieCoreRandom.deriveSeed("human-glances"));
const props = (start: number) => ({
  subject: "a",
  turns: [{ speaker: "b", start, end: start + 2 }],
  partner: (): string => "b",
  random,
  eyes: 1.6,
});

test("refuses a turn that starts before the film on its start", () => {
  assert.equal(readMotionFinding(prepareHumanGlances(props(-0.5))).path, "turns.start");
});
