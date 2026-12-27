import assert from "node:assert/strict";
import type { IAutoMovieHumanHeadIdentity, IAutoMovieHumanMouth } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";
import { closeHumanLips } from "./closeHumanLips";

const WIDTH: number = 50;
const HEAD: Pick<IHumanHead, "front" | "stomion" | "landmarks"> = {
  front: () => 140, stomion: 1500,
  landmarks: { labraleSuperius: [0, 1508, 140], labraleInferius: [0, 1490, 140] } as unknown as IHumanHead["landmarks"],
};

function close(mouth: Partial<IAutoMovieHumanMouth> = {}): IHumanMouth {
  return closeHumanLips(HEAD, {
    face: { mouth: { width: WIDTH, upperVermilionHeight: 8, lowerVermilionHeight: 10, ...mouth } },
  } as IAutoMovieHumanHeadIdentity);
}

/** Height of the line between the lips under stomion. */
function below(mouth: IHumanMouth, side: number): number {
  return 1500 - mouth.contact(side)[0];
}

/** Heights of the upper border over its middle from there to halfway out. */
function bow(mouth: IHumanMouth): number[] {
  const middle = mouth.border(0, "upper")[0];
  return Array.from({ length: 51 }, (_, i) => mouth.border(i / 100, "upper")[0] - middle);
}

describe("closeHumanLips", () => {
  test.each([8, 16])("registration reads %i intervals of the actual contact with no face depth queries", (intervals) => {
    let reads: number = 0;
    const mouth = closeHumanLips({
      ...HEAD, stomion: 100,
      landmarks: { ...HEAD.landmarks, labraleSuperius: [0, 108, 140], labraleInferius: [0, 90, 140] },
      front: () => { ++reads; return 140; },
    }, { face: { mouth: { width: WIDTH, commissureDrop: 4, tubercleHeight: 0 } } } as IAutoMovieHumanHeadIdentity);
    const heights: number[] = Array.from({ length: intervals + 1 }, (_, i) => mouth.middle(i / intervals));
    assert.equal(reads, 0);
    for (const [i, y] of heights.entries()) {
      const side: number = i / intervals;
      assert.equal(y, 100 - 4 * side * side);
      assert.equal(mouth.contact(side)[0], y);
    }
    assert.ok(reads > 0);
  });

  test("drops the corners by the way the person states, whatever the tubercle", () => {
    for (const commissureDrop of [-4, 0, 6]) for (const tubercleHeight of [0, 0.6, 3])
      assert.ok(Math.abs(below(close({ commissureDrop, tubercleHeight }), 1) - commissureDrop) < 1e-6, `${commissureDrop}`);
  });

  test("hangs the middle of the upper lip by the way the person states", () => {
    const [flat, full] = [close({ tubercleHeight: 0 }), close({ tubercleHeight: 2 })];
    assert.equal(below(flat, 0), 0);
    assert.equal(below(full, 0), 0);
    // Beside the tubercle the line stands higher by its height, less the way that the fall to the corners takes back.
    assert.ok(Math.abs(below(flat, 0.5) - below(full, 0.5) - 2 * (1 - 0.25)) < 0.03);
  });

  test("raises the peaks of the bow over its middle by the height the person states", () => {
    for (const cupidsBowHeight of [0, 1, 3]) {
      const heights: number[] = bow(close({ cupidsBowHeight }));
      assert.ok(Math.abs(heights[20]! - cupidsBowHeight) < 1e-9, `${cupidsBowHeight}`);
      assert.ok(Math.max(...heights) - cupidsBowHeight < 0.15, `${cupidsBowHeight}: ${Math.max(...heights)}`);
    }
    assert.ok(Math.max(...bow(close())) > 0);
  });

  test("lays the skin round the red and the line of a person who states neither fall nor tubercle by the width of the mouth", () => {
    const [own, large]: [IHumanMouth, IHumanMouth] = [close(), close({ width: 1.2 * WIDTH })];
    for (const [now, then] of [
      [large.breadth, own.breadth], [large.lap, own.lap], [large.slit.behind(0), own.slit.behind(0)], [below(large, 1), below(own, 1)], [below(large, 0.3), below(own, 0.3)],
    ] as const)
      assert.ok(Math.abs(now - 1.2 * then) < 1e-9);
  });

  test("leaves the lower border and the middle of the upper one to their own measures", () => {
    for (const mouth of [close(), close({ cupidsBowHeight: 3 }), close({ tubercleHeight: 2 })]) {
      assert.equal(mouth.border(0, "upper")[0], 1508);
      assert.equal(mouth.border(0, "lower")[0], 1490);
    }
  });
});
