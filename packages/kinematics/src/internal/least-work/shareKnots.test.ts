import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { shareKnots } from "./shareKnots";

function curve(...times: readonly number[]): IAutoMovieStagedCurve {
  return { kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: new Float64Array(4 * (times.length - 1)) };
}

test("curves of equal knots hold one list, and lists that differ in one place stay apart", (): void => {
  const [first, same, inside, begin, end, longer] = [
    curve(0, 1, 2), curve(0, 1, 2), curve(0, 1.5, 2), curve(0.5, 1, 2), curve(0, 1, 2.5), curve(0, 0.5, 1, 2),
  ];
  const shared = shareKnots([first!, null, same!, inside!, begin!, end!, longer!]);
  assert.equal(shared[1], null);
  assert.equal(shared[2]!.times, first!.times);
  assert.equal(shared[2]!.coefficients, same!.coefficients);
  // A curve whose list stays is handed on as it is.
  assert.deepEqual([0, 3, 4, 5, 6].map((index) => shared[index]), [first, inside, begin, end, longer]);
  for (const index of [3, 4, 5, 6]) assert.notEqual(shared[index]!.times, first!.times);
});
