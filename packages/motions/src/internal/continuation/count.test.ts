import type {
  IAutoMovieComposition,
  IAutoMovieMotionError,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { count } from "./count";

function intent(capability: string, cut: boolean = false): IAutoMovieComposition {
  return {
    type: "intent",
    intent: {
      subject: "ann",
      capability,
      ...(cut ? { until: { type: "share", ratio: 0.5 } } : {}),
    },
  };
}

/** Two walks in sequence beside a wave, then an anchored bow. */
const TREE: IAutoMovieComposition = {
  type: "sequence",
  parts: [
    {
      type: "parallel",
      parts: [
        { type: "sequence", parts: [intent("walk"), intent("walk")] },
        intent("wave"),
      ],
    },
    { type: "at", anchor: "wave", offset: 0.5, part: intent("bow") },
  ],
};

test("counts every action leaf in walk order through groups and anchors", (): void => {
  assert.equal(requireMotionValue(count(TREE, false)), 4);
  assert.equal(requireMotionValue(count(intent("sit", true), false)), 1);
  assert.equal(requireMotionValue(count({ type: "sequence", parts: [] }, false)), 0);
});

test("admits only ordinary groups of whole actions in a replacement", (): void => {
  const group: IAutoMovieComposition = {
    type: "parallel",
    parts: [intent("walk"), intent("wave")],
  };
  assert.equal(requireMotionValue(count(group, true)), 2);
  const cut: ReturnType<typeof count> = count(intent("sit", true), true);
  const cutError: IAutoMovieMotionError = readMotionFinding(cut);
  assert.equal(cut.value, null);
  assert.equal(cutError.kind, "rule");
  assert.equal(cutError.path, "suffix.intent.until");
  assert.deepEqual(cutError.value, { type: "share", ratio: 0.5 });
  assert.match(cutError.reason, /cannot cut an action/);

  const anchored: ReturnType<typeof count> = count(TREE, true);
  const anchorError: IAutoMovieMotionError = readMotionFinding(anchored);
  assert.equal(anchored.value, null);
  assert.equal(anchorError.kind, "rule");
  assert.equal(anchorError.path, "suffix");
  assert.equal(anchorError.value, TREE.parts[1]);
  assert.match(anchorError.reason, /anchor-relative placement/);
});
