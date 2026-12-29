import type { IAutoMovieError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFinding } from "./humanFinding";
import { passHumanFindings } from "./passHumanFindings";

const [first, second]: readonly IAutoMovieError[] = ["part", "own"].map((reason) =>
  humanFinding("human.layers", "uncertain", [], "a rest", reason),
);

test("checks passHumanFindings against an independent control", (): void => {
  const partial = Object.freeze({ id: "retained" });
  for (const [a, b] of [[first!, second!], [second!, first!], [first!, second!]] as const)
    for (const value of [partial, null]) {
      const result = passHumanFindings(
        { success: false, value: null, errors: [a], warnings: [b] },
        value, { success: false, value: null, errors: [b], warnings: [a] },
      );
      assert.deepEqual(result, { success: false, value, errors: [a, b], warnings: [b, a] });
      assert.equal(result.value, value);
    }
});

test("what was made keeps the errors of its part and its own, in that order", (): void => {
  assert.deepEqual(
    passHumanFindings({ success: false, value: 1, errors: [first!] }, 2, { success: false, value: null, errors: [second!] }),
    { success: false, value: 2, errors: [first, second] },
  );
});

test("a part without an error leaves a success, with its warnings", (): void => {
  assert.deepEqual(passHumanFindings({ success: true, value: 1 }, 2), { success: true, value: 2 });
  assert.deepEqual(
    passHumanFindings({ success: true, value: 1, warnings: [first!] }, 2),
    { success: true, value: 2, warnings: [first] },
  );
});
