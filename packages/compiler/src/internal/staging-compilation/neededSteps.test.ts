import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "./ITimed";
import { neededSteps } from "./neededSteps";

/** Steps by the numbers of the moments at which their bodies begin, with the steps that each waits for. */
const stepsOf = (steps: readonly { readonly from: readonly number[]; readonly after: readonly number[] }[]): ITimed["steps"] =>
  steps.map(({ from, after }) => ({ stretches: from.map((one, body) => ({ body, from: one, to: 1 })), runs: [], after: Int32Array.from(after) }));
const schedule = { seconds: Float64Array.of(0, 9, 2, 5) } as ITimed["schedule"];

describe("The steps that are worked on before something is decided", (): void => {
  test("those that begin before it are needed, with all that they wait for", (): void => {
    const steps = stepsOf([{ from: [3], after: [] }, { from: [3], after: [] }, { from: [3, 2], after: [] }, { from: [0], after: [1] }]);
    // Step 1 begins behind the decision, but step 3 waits for it. Step 0 serves nobody.
    assert.deepEqual([...neededSteps({ steps, schedule }, 4)].sort((a, b) => a - b), [1, 2, 3]);
  });

  test("without a decision all are needed, and none before the first one begins", (): void => {
    const steps = stepsOf([{ from: [2], after: [] }, { from: [3], after: [0] }]);
    assert.equal(neededSteps({ steps, schedule }, Infinity).size, 2);
    assert.equal(neededSteps({ steps, schedule }, 2).size, 0);
  });
});
