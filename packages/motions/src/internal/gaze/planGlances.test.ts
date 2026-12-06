import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieMotionHumanConversation, IAutoMovieMotionHumanGaze } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planGlances } from "./planGlances";

type Turn = IAutoMovieMotionHumanConversation.ITurn;
const random = AutoMovieEngineRandom.createRandom(AutoMovieEngineRandom.deriveSeed("plan-glances"));
const props = (turns: readonly Turn[]) => ({ subject: "a", turns, partner: (): string => "b", random, eyes: 1.6 });
const opening: Turn = { speaker: "a", start: 0, end: 2 };
const reply: Turn = { speaker: "b", start: 2.5, end: 6, anchor: "reply" };

test("plans an anchored turn the same whatever turns precede it", () => {
  const alone: IAutoMovieMotionHumanGaze.ILayer[] = planGlances(props([reply]));
  const after: IAutoMovieMotionHumanGaze.ILayer[] = planGlances(props([opening, reply])).filter(
    (layer: IAutoMovieMotionHumanGaze.ILayer): boolean => layer.start >= reply.start,
  );
  assert.deepEqual(after, alone);
});

test("keeps each turn's glances within it, in order", () => {
  const layers: IAutoMovieMotionHumanGaze.ILayer[] = planGlances(props([opening, reply]));
  assert.ok(layers.length >= 2);
  for (const [i, layer] of layers.entries()) {
    if (i > 0) assert.ok(layer.start >= layers[i - 1]!.start);
    assert.ok(layer.end === undefined || layer.end > layer.start);
  }
});

test("refuses a reused anchor before planning", () => {
  assert.throws(
    () => planGlances(props([{ ...opening, anchor: "reply" }, reply])),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "turns.anchor",
  );
});
