
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";
import { prepareAlternatingStride } from "./prepareAlternatingStride";

/** Front-to-back leg pairs stepping two strides a second from 2 to 3.25 s. */
const WINDOW = { start: 2, end: 3.25, frequency: 2 };
const TRIPOD: AutoMovieMotionInvertebrate.ITripod = {
  ...WINDOW,
  pairs: [
    { left: "l1", right: "r1" },
    { left: "l2", right: "r2" },
    { left: "l3", right: "r3" },
  ],
};
const TETRAPOD: AutoMovieMotionInvertebrate.ITetrapod = {
  ...WINDOW,
  pairs: [...TRIPOD.pairs, { left: "l4", right: "r4" }],
};

describe("prepareAlternatingStride", () => {
  test("alternates two diagonal support groups, half a stride each", () => {
    for (const [props, bearing] of [
      // An insect's tripods.
      [TRIPOD, ["l1", "r2", "l3"]],
      // A spider's tetrapods.
      [TETRAPOD, ["r1", "l2", "r3", "l4"]],
    ] as const) {
      const result = prepareAlternatingStride(props);
      const pairs: readonly AutoMovieMotionInvertebrate.ILegPair[] = props.pairs;
      assert.ok(result.success && result.value !== null);
      assert.deepEqual(
        result.value.footfalls(2),
        pairs
          .flatMap(({ left, right }) => [left, right])
          .map((effector: string) => ({
            effector,
            touchdown: (bearing as readonly string[]).includes(effector) ? 0 : 0.5,
            duty: 0.5,
          })),
      );
    }
  });
});
