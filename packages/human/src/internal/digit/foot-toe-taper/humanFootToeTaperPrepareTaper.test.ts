import type { IAutoMovieHumanDigitSpan, IAutoMovieHumanFootToeTaper } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_DIGIT_SPAN_KNOTS } from "../digit-span/HUMAN_DIGIT_SPAN_KNOTS";
import { humanFootToeTaperPrepareTaper } from "./humanFootToeTaperPrepareTaper";

const TOLERANCE: number = 1e-12;

describe("humanFootToeTaperPrepareTaper", () => {
  test("passes through each station's knot over the web's, and holds the end shares outside the stations", () => {
    // Second toe, joints at 0.5 and 0.75 of a 40 mm line with a 6 mm shaft:
    // the web at 10 mm, PIP at 20, DIP at 30 and the cap from 34.
    const at: (s: number) => IAutoMovieHumanFootToeTaper.AtResult = humanFootToeTaperPrepareTaper(1, 40, 6);
    near(at(10), [1, 1, 1]);
    near(at(20), share(1));
    near(at(30), share(2));
    near(at(34), share(3));
    near(at(0), [1, 1, 1]);
    near(at(80), share(3));
  });

  test("gives the hallux, with one interphalangeal joint, the DIP knot at that joint", () => {
    const at: (s: number) => IAutoMovieHumanFootToeTaper.AtResult = humanFootToeTaperPrepareTaper(0, 40, 8);
    near(at(10), [1, 1, 1]);
    near(at(20), share(2));
    near(at(32), share(3));
  });

  test("tapers each share monotonically between stations", () => {
    const at: (s: number) => IAutoMovieHumanFootToeTaper.AtResult = humanFootToeTaperPrepareTaper(2, 40, 6);
    let last: IAutoMovieHumanFootToeTaper.AtResult = at(10);
    for (let s: number = 10.5; s <= 34; s += 0.5) {
      const next: IAutoMovieHumanFootToeTaper.AtResult = at(s);
      assert.ok(next[0] <= last[0] + TOLERANCE, `${s} width`);
      assert.ok(next[1] <= last[1] + TOLERANCE, `${s} plantar`);
      assert.ok(next[2] <= last[2] + TOLERANCE, `${s} dorsal`);
      last = next;
    }
  });

  test("keeps the whole section when the stations crowd into less than one gap", () => {
    // A 1 mm line puts every station within the least spacing of the first.
    const at: (s: number) => IAutoMovieHumanFootToeTaper.AtResult = humanFootToeTaperPrepareTaper(1, 1, 6);
    assert.deepEqual(at(0.4), [1, 1, 1]);
  });
});

/** A station's knot over the web's, width, plantar and dorsal. */
function share(index: number): [number, number, number] {
  const web: IAutoMovieHumanDigitSpan.IKnot | undefined = HUMAN_DIGIT_SPAN_KNOTS[0];
  const knot: IAutoMovieHumanDigitSpan.IKnot | undefined = HUMAN_DIGIT_SPAN_KNOTS[index];
  assert.ok(web !== undefined && knot !== undefined);
  return [knot.width / web.width, knot.palmar / web.palmar, knot.dorsal / web.dorsal];
}

function near(actual: IAutoMovieHumanFootToeTaper.AtResult, expected: [number, number, number]): void {
  assert.ok(Math.abs(actual[0] - expected[0]) <= TOLERANCE, `${actual} vs ${expected}`);
  assert.ok(Math.abs(actual[1] - expected[1]) <= TOLERANCE, `${actual} vs ${expected}`);
  assert.ok(Math.abs(actual[2] - expected[2]) <= TOLERANCE, `${actual} vs ${expected}`);
}
