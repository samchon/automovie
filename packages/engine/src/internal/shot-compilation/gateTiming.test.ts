import type { IAutoMovieActionCall, IAutoMovieEnginePerformShotGateContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gateTiming } from "./gateTiming";

function check(action: object): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const context = {
    performance: { duration: 4 },
    out: { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) },
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  gateTiming(context, action as IAutoMovieActionCall, "$a");
  return items;
}

describe("gateTiming", (): void => {
  test("a span inside the shot, or auto from before its end, is valid", (): void => {
    assert.deepEqual(check({ start: 0, duration: 4 }), []);
    assert.deepEqual(check({ start: 3.5, duration: "auto", repeat: 2 }), []);
  });

  test("a start outside the shot is a start fault", (): void => {
    assert.deepEqual(check({ start: -1, duration: 1 }), [["$a.start", -1]]);
  });

  test("an auto duration starting at the shot end has no span", (): void => {
    assert.deepEqual(check({ start: 4, duration: "auto" }), [["$a.duration", "auto"]]);
  });

  test("a timed duration must be positive and end inside the shot", (): void => {
    assert.deepEqual(check({ start: 1, duration: 0 }), [["$a.duration", 0]]);
    assert.deepEqual(check({ start: 3, duration: 2 }), [["$a.duration", 2]]);
    assert.deepEqual(check({ start: 5, duration: -1 }), [
      ["$a.start", 5],
      ["$a.duration", -1],
    ]);
  });

  test("a repeat must be a positive integer", (): void => {
    for (const repeat of [0, 1.5, -2])
      assert.deepEqual(check({ start: 0, duration: 1, repeat }), [["$a.repeat", repeat]]);
    assert.deepEqual(check({ start: 0, duration: 1, repeat: 1 }), []);
  });
});
