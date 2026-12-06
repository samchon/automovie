import type { IAutoMovieComposition, IAutoMovieMotionHumanPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { continuationCompile } from "./continuationCompile";

/** One action of `ann`. */
function intent(capability: string): IAutoMovieComposition {
  return { type: "intent", intent: { subject: "ann", capability } };
}

/** A performance input of the composition; no performer is read before a refusal. */
function input(composition: IAutoMovieComposition): IAutoMovieMotionHumanPerformance.IInput {
  return { seed: "unit", performers: [], composition };
}

/** A walk then a wave. */
const SOURCE: IAutoMovieComposition = {
  type: "sequence",
  parts: [intent("walk"), intent("wave")],
};

test("refuses a source that is no sequence or a split that keeps no head or no tail", () => {
  for (const [composition, retained] of [
    [intent("walk"), 1],
    [SOURCE, 0],
    [SOURCE, 2],
    [SOURCE, 3],
  ] as const)
    assert.throws(
      () => continuationCompile(input(composition), 0, retained, intent("bow")),
      /^Error: Human performance continuation: choose complete leading groups of a source sequence with an existing tail\.$/,
      `${composition.type} keeping ${retained}`,
    );
});

test("refuses a negative source second", () => {
  assert.throws(
    () => continuationCompile(input(SOURCE), -0.5, 1, intent("bow")),
    /the source second must be nonnegative/,
  );
});

test("refuses a retained head or a replacement that places no action", () => {
  const empty: IAutoMovieComposition = { type: "sequence", parts: [] };
  assert.throws(
    () =>
      continuationCompile(
        input({ type: "sequence", parts: [empty, intent("wave")] }),
        0,
        1,
        intent("bow"),
      ),
    /the retained groups and replacement must both place actions/,
  );
  assert.throws(
    () => continuationCompile(input(SOURCE), 0, 1, empty),
    /the retained groups and replacement must both place actions/,
  );
});
