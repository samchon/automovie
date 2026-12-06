import { AutoMovieEngineHandAnthropometry } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { drinkwareFingerLoop } from "./drinkwareFingerLoop";

describe("drinkwareFingerLoop", (): void => {
  test("admits the index and middle fingers side by side at their middle joints", (): void => {
    for (const k of [0, 1] satisfies (0 | 1)[]) {
      const loop = drinkwareFingerLoop(k);
      const fingers = [1, 2].map((digit: number) => AutoMovieEngineHandAnthropometry.JOINTS[k][digit]?.[1]);
      let breadths: number = 0;
      for (const finger of fingers) {
        assert.ok(finger !== undefined);
        breadths += finger.breadth;
        // The loop's depth passes this finger's own cross-section, in metres.
        assert.ok(loop.deep * 1000 >= Math.sqrt(finger.girth ** 2 / 4 - finger.breadth ** 2) - 1e-9);
      }
      assert.ok(Math.abs(loop.tall * 1000 - breadths) <= 1e-9, "two breadths, millimetres to metres");
    }
  });

  test("opens a man's loop at least as wide and deep as a woman's", (): void => {
    const woman = drinkwareFingerLoop(0);
    const man = drinkwareFingerLoop(1);
    assert.ok(man.tall >= woman.tall);
    assert.ok(man.deep >= woman.deep);
  });
});
