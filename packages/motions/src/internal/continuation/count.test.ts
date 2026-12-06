import type { IAutoMovieComposition } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    { type: "parallel", parts: [{ type: "sequence", parts: [intent("walk"), intent("walk")] }, intent("wave")] },
    { type: "at", anchor: "wave", offset: 0.5, part: intent("bow") },
  ],
};

test("counts every action leaf in walk order through groups and anchors", () => {
  assert.equal(count(TREE, false), 4);
  assert.equal(count(intent("sit", true), false), 1);
  assert.equal(count({ type: "sequence", parts: [] }, false), 0);
});

test("admits only ordinary groups of whole actions in a replacement", () => {
  assert.equal(count({ type: "parallel", parts: [intent("walk"), intent("wave")] }, true), 2);
  assert.throws((): unknown => count(intent("sit", true), true), /cannot cut an action/);
  assert.throws((): unknown => count(TREE, true), /anchor-relative placement/);
});
