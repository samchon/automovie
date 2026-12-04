import type {
  IAutoMovieMotionInfluence,
  IAutoMovieMotionModifier,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionStack as Stack } from "../index";

const window: IAutoMovieMotionInfluence = {
  start: 1, end: 3, rise: 0.5, fall: 0.5, peak: 1,
};

describe("AutoMovieEngineMotionStack", () => {
  test("orders by stage and preserves the order of entries in each stage", () => {
    const modifiers = [
      { stage: "layer", name: "a" },
      { stage: "aim", name: "aim" },
      { stage: "layer", name: "b" },
      { stage: "warp", name: "warp" },
    ] as const;
    assert.deepEqual(Stack.order(modifiers).map(({ name }) => name), ["warp", "aim", "a", "b"]);
  });

  test("ramps through half weight and gives a shared boundary to the later window", () => {
    const weight = Stack.prepareWeight(window);
    assert.deepEqual([0.5, 1.25, 2, 2.75, 3].map(weight), [0, 0.5, 1, 0.5, 0]);
    const step = (start: number, end: number): ((t: number) => number) =>
      Stack.prepareWeight({ start, end, rise: 0, fall: 0, peak: 0.5 });
    assert.deepEqual([step(1, 2)(2), step(2, 3)(2), step(2, 2)(2)], [0, 0.5, 0]);
  });

  test("blends each active modifier into the current pose and can limit the prefix", () => {
    type Modifier = IAutoMovieMotionModifier<"x", number>;
    const modifiers: Modifier[] = [
      { name: "set", stage: "aim", channels: ["x"], influence: window, write: () => 5 },
      {
        name: "add",
        stage: "layer",
        channels: ["x"],
        influence: { ...window, peak: 0.5 },
        write: ({ posture }) => posture + 4,
      },
      {
        name: "inactive",
        stage: "contact",
        channels: ["x"],
        influence: { ...window, start: 5, end: 6 },
        write: () => assert.fail("an inactive modifier must not write"),
      },
    ];
    const moment = {
      posture: 1,
      time: 2,
      write: (modifier: Modifier, _index: number, posture: number): number =>
        modifier.write({ posture, time: 2, before: () => 1 }),
    };
    const blend = (before: number, after: number, _channels: readonly "x"[], weight: number): number =>
      before + (after - before) * weight;
    assert.equal(Stack.prepareApply({ modifiers, blend })(moment), 7);
    assert.equal(Stack.prepareApply({ modifiers, blend, count: 1 })(moment), 5);
  });
});
