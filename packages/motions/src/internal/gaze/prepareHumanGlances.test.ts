import { AutoMovieEngineRandom } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planGlances } from "./planGlances";
import { prepareHumanGlances } from "./prepareHumanGlances";

const random = AutoMovieEngineRandom.createRandom(AutoMovieEngineRandom.deriveSeed("human-glances"));
const props = (start: number) => ({
  subject: "a",
  turns: [{ speaker: "b", start, end: start + 2 }],
  partner: (): string => "b",
  random,
  eyes: 1.6,
});

test("plans the glances of turns that start on the film", () => {
  assert.deepEqual(prepareHumanGlances(props(0.5)), planGlances(props(0.5)));
});

test("refuses a turn that starts before the film on its start", () => {
  assert.throws(
    () => prepareHumanGlances(props(-0.5)),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "turns.start",
  );
});
