import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftWorldJetLocal,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { loftWorldJet } from "./loftWorldJet";

describe("loftWorldJet", () => {
  const local: IAutoMovieLoftWorldJetLocal = {
    p: [2, 3],
    s: [5, 7],
    t: [17, 19],
    ss: [11, 13],
    st: [23, 29],
    tt: [31, 37],
  };
  const frame: number[][] = [
    [10, 20, 30, 1, 0, 0, 0, 0, 1],
    [1, 2, 3, 0, 2, 0, 0, 3, 0],
    [4, 5, 6, 0, 0, 5, 7, 0, 0],
  ];

  test("places all six jet vectors using the moving-frame product rule", () => {
    assert.deepEqual(loftWorldJet(local, frame), {
      p: [12, 20, 33],
      s: [6, 15, 10],
      t: [17, 0, 19],
      ss: [36, 67, 29],
      st: [23, 91, 29],
      tt: [31, 0, 37],
    });
  });

  test("refuses overflowing placement and propagates a required coordinate error", () => {
    const scaled: number[][] = frame.map((row: number[]): number[] => [...row]);
    scaled[0]![3] = 2;
    assert.throws(
      () => loftWorldJet(
        { ...local, t: [Number.MAX_VALUE, 19] }, scaled,
      ),
      /The world total2 overflows binary64/,
    );
    const marker: Error = new Error("phase coordinate");
    const t: AutoMovieVector2Tuple = [...local.t];
    Object.defineProperty(t, 1, {
      get(): never {
        throw marker;
      },
    });
    assert.throws(
      () => loftWorldJet({ ...local, t }, frame),
      (error: unknown): boolean => error === marker,
    );
  });
});
