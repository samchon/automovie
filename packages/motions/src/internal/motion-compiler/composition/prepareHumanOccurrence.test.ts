import type {
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanChance,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { defaultsNumber } from "../../defaults/defaultsNumber";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareHumanOccurrence } from "./prepareHumanOccurrence";

type Binding = IAutoMovieMotionHumanBinding<string, string>;

const program: IAutoMovieMotionHumanComposition<string, string> = {
  type: "human",
  timing: { type: "input" },
  base: { type: "entered", props: {} },
  parts: [
    { type: "inputs", index: 0, over: [0] },
    { type: "inputs", index: 1, over: [0, 1] },
  ],
  policy: {},
};

describe("an occurrence with a chance", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  /** A chance that falls at a rate, citing its source. */
  function rated(rate: number): IAutoMovieMotionHumanChance {
    return {
      type: "rate",
      key: "rifle.misfire",
      rate,
      source: { type: "cited", citation: "trials" },
    };
  }

  function decide(binding: Binding): ReturnType<ReturnType<typeof prepareHumanOccurrence>> {
    return prepareHumanOccurrence(program)(motionActionContext(body, {}), binding);
  }

  test("plays the other inputs when it falls, its own when it does not, and publishes the rate it read", () => {
    const play: Binding = { decisive: "misfire", groups: [[], []] };
    for (const rate of [0, 1]) {
      const binding: Binding = {
        decisive: "break",
        groups: [[], []],
        instead: { when: rated(rate), play },
      };
      const decided = requireMotionValue(decide(binding));
      assert.equal(decided.binding?.decisive, rate === 1 ? "misfire" : "break");
      const [published] = decided.parts as readonly IAutoMovieMotionHumanPreparedPart[];
      assert.deepEqual(published?.variations, [
        {
          key: "rifle.misfire",
          value: rate,
          source: { type: "cited", citation: "trials" },
        },
      ]);
    }
  });

  test("refuses a rate that is no probability on its own address, however deep", () => {
    const nested = decide({
      instead: {
        when: rated(1),
        play: { instead: { when: rated(2), play: {} } },
      },
    });
    assert.ok(!nested.success);
    assert.deepEqual(nested.errors.map(({ axis }) => axis), [
      "instead.play.instead.when.rate",
    ]);
  });

  test("replaces a default of the inputs that play, and of no others", () => {
    const overriding: Binding = {
      groups: [
        [],
        [
          {
            type: "defaults",
            props: {
              overrides: [
                { key: "step.length", value: 0.6, citation: "measured stride" },
              ],
            },
          },
        ],
      ],
    };
    for (const rate of [0, 1]) {
      const { context } = requireMotionValue(
        decide({
          groups: [[], []],
          instead: { when: rated(rate), play: overriding },
        }),
      );
      assert.equal(
        defaultsNumber(context, { key: "step.length" }).value === 0.6,
        rate === 1,
      );
    }
  });

  test("publishes a refused override where it stands and keeps the occurrence", () => {
    const { parts } = requireMotionValue(
      decide({
        groups: [
          [],
          [
            {
              type: "defaults",
              props: {
                overrides: [
                  { key: "step.length", value: NaN, citation: "a typo" },
                ],
              },
            },
          ],
        ],
      }),
    );
    const refused = parts[0]!;
    assert.ok("success" in refused && !refused.success);
    assert.deepEqual(refused.errors.map(({ axis }) => axis), [
      "groups[1][0].props.overrides[0].value",
    ]);
  });
});
