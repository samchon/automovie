import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IScoreJump } from "./IScoreJump";
import type { IScoreRepeat } from "./IScoreRepeat";
import { playScoreBars } from "./playScoreBars";

/** One bar, with what it says beyond nothing. */
function bar(marks: Partial<IScoreRepeat> = {}): IScoreRepeat {
  return {
    forward: false,
    backward: null,
    endings: null,
    segno: [],
    coda: [],
    dacapo: null,
    dalsegno: null,
    tocoda: null,
    fine: null,
    ...marks,
  };
}

/** A jump that is taken where it normally is. */
function jump(target: string = ""): IScoreJump {
  return { target, times: null };
}

/** The played bars as letters, the first bar being A. */
function order(...bars: readonly IScoreRepeat[]): string {
  return playScoreBars(bars, (at: number, reason: string): void => {
    assert.fail(at + ": " + reason);
  })
    .map(({ bar: at }): string => String.fromCharCode(65 + at))
    .join("");
}

const BACK: Partial<IScoreRepeat> = {
  backward: { times: null, afterJump: false },
};

describe("playScoreBars", (): void => {
  test("plays a section between its repeat signs twice, or as often as written", (): void => {
    assert.equal(order(bar(), bar({ forward: true, ...BACK }), bar()), "ABBC");
    assert.equal(order(bar(), bar(BACK), bar(BACK)), "ABABCC");
    assert.equal(
      order(bar({ backward: { times: 4, afterJump: false } }), bar()),
      "AAAAB",
    );
  });

  test("plays each ending on the times it names", (): void => {
    const start: IScoreRepeat = bar({ forward: true });
    const first: IScoreRepeat = bar({ endings: [1], ...BACK });
    const second: IScoreRepeat = bar({ endings: [2] });
    assert.equal(order(bar(), start, first, second, bar()), "ABCBDE");
    assert.equal(
      order(start, bar({ endings: [1, 2], ...BACK }), bar({ endings: [3] }), bar()),
      "ABABACD",
    );
    // The section after the endings counts its own times.
    assert.equal(order(start, first, second, bar(BACK), bar()), "ABACDDE");
  });

  test("returns to the start and ends at the fine", (): void => {
    assert.equal(
      order(bar(), bar({ fine: jump() }), bar({ dacapo: jump() })),
      "ABCAB",
    );
    // After the jump the repeat is not taken and the last ending is played.
    assert.equal(
      order(
        bar(),
        bar({ endings: [1], ...BACK }),
        bar({ endings: [2], fine: jump() }),
        bar({ dacapo: jump() }),
      ),
      "ABACDAC",
    );
    assert.equal(
      order(
        bar({ backward: { times: null, afterJump: true } }),
        bar({ dacapo: jump() }),
      ),
      "AABAAB",
    );
  });

  test("returns to a segno and leaves for the coda of the same name", (): void => {
    assert.equal(
      order(
        bar(),
        bar({ segno: ["x"] }),
        bar({ tocoda: jump("y") }),
        bar({ dalsegno: jump("x") }),
        bar({ coda: ["y"] }),
      ),
      "ABCDBCE",
    );
  });

  test("takes a jump on the playings it lists", (): void => {
    assert.equal(
      order(bar(), bar({ dacapo: { target: "", times: [1, 2] } }), bar()),
      "ABABABC",
    );
  });

  test("goes on past a jump whose sign is missing, and says so", (): void => {
    const missing: number[] = [];
    const played: ReturnType<typeof playScoreBars> = playScoreBars(
      [bar({ dalsegno: jump("x") }), bar()],
      (at: number): void => {
        missing.push(at);
      },
    );
    assert.deepEqual(played, [
      { bar: 0, pass: 1 },
      { bar: 1, pass: 1 },
    ]);
    assert.deepEqual(missing, [0]);
  });
});
