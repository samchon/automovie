import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitEquineBreathing } from "./admitEquineBreathing";

describe("admitEquineBreathing", (): void => {
  test("returns the efforts in start order, touching windows admitted", (): void => {
    const late = { from: 10, duration: 5, rate: 40, depth: 0.01 };
    const early = { from: 0, duration: 10, rate: 12, depth: 0.004 };
    const efforts = [late, early];
    assert.deepEqual(admitEquineBreathing("horse", efforts), [early, late]);
    assert.deepEqual(efforts, [late, early]);
    assert.deepEqual(admitEquineBreathing("horse", []), []);
  });

  test("refuses an empty window, a recovery below rest and an overlap", (): void => {
    for (const efforts of [
      [{ from: 0, duration: 0, rate: 40, depth: 0.01 }],
      [{ from: 0, duration: 1, rate: 11.9, depth: 0.01 }],
      [{ from: 0, duration: 1, rate: 40, depth: 0.0039 }],
      [
        { from: 0, duration: 10, rate: 40, depth: 0.01 },
        { from: 9.5, duration: 1, rate: 40, depth: 0.01 },
      ],
    ])
      assert.throws(
        (): unknown => admitEquineBreathing("horse", efforts),
        AutoMovieArchetypeRefusal,
      );
  });
});
