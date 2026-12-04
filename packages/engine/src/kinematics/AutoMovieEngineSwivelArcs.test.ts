import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSwivelArcs } from "../index";

const COSINE: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 1, c: 0 };
const SINE: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 0, c: 1 };

describe("AutoMovieEngineSwivelArcs", () => {
  test("fits samples and combines the coefficients of independent waves", () => {
    const fit = AutoMovieEngineSwivelArcs.fitted(5, 4, 1);
    assert.deepEqual(fit, { a: 3, b: 2, c: 1 });
    const scaled = AutoMovieEngineSwivelArcs.scaled(fit, -2);
    assert.deepEqual(scaled, { a: -6, b: -4, c: -2 });
    assert.deepEqual(AutoMovieEngineSwivelArcs.combined(scaled, 1, SINE, 3), {
      a: -6,
      b: -4,
      c: 1,
    });
  });

  test("distinguishes cosine crossings, tangency, and whole-turn coverage", () => {
    const arc = AutoMovieEngineSwivelArcs.above(COSINE, 0.5);
    assert.ok(arc !== null && arc !== "all");
    assert.ok(Math.abs(arc.from + 60) <= 1e-12);
    assert.ok(Math.abs(arc.to - 60) <= 1e-12);
    assert.equal(AutoMovieEngineSwivelArcs.above(COSINE, 1), null);
    assert.equal(AutoMovieEngineSwivelArcs.above(COSINE, -2), "all");
    assert.deepEqual(AutoMovieEngineSwivelArcs.roots(COSINE), [270, 90]);
    assert.deepEqual(AutoMovieEngineSwivelArcs.roots({ ...COSINE, a: 1 }), [
      180,
    ]);
    assert.deepEqual(AutoMovieEngineSwivelArcs.roots({ ...COSINE, a: 2 }), []);
    assert.deepEqual(AutoMovieEngineSwivelArcs.roots({ a: 0, b: 0, c: 0 }), []);
  });

  test("finds an interval endpoint or an included trough", () => {
    const lowest = AutoMovieEngineSwivelArcs.prepareLowest(COSINE);
    assert.ok(Math.abs(lowest(-30, 30) - Math.sqrt(3) / 2) <= 1e-12);
    assert.equal(lowest(90, 270), -1);
    assert.equal(lowest(0, 400), -1);
    assert.equal(AutoMovieEngineSwivelArcs.least(SINE), -90);
    assert.equal(AutoMovieEngineSwivelArcs.least({ a: 4, b: 0, c: 0 }), null);
  });

  test("merges touching and wrapped arcs and recognizes a covered turn", () => {
    const union = AutoMovieEngineSwivelArcs.union;
    assert.deepEqual(
      union([
        { from: 350, to: 370 },
        { from: 10, to: 20 },
      ]),
      [
        { from: -350, to: -340 },
        { from: -10, to: 20 },
        { from: 350, to: 380 },
        { from: 710, to: 730 },
      ],
    );
    assert.equal(
      union([
        { from: 0, to: 200 },
        { from: 190, to: 370 },
      ]),
      "all",
    );
    const lifted = 2 ** 62 - 3 * 512;
    assert.equal(union([{ from: lifted, to: lifted + 512 }]), "all");
  });

  test("queries covered, nearest and complementary intervals on adjacent turns", () => {
    const K = AutoMovieEngineSwivelArcs;
    const range = K.union([{ from: 350, to: 380 }]);
    const covers = K.prepareCovers(range);
    const nearest = K.prepareNearest(range);
    assert.equal(covers(355, 365), true);
    assert.equal(covers(715, 718), true);
    assert.equal(covers(25, 30), false);
    assert.equal(K.prepareCovers("all")(0, 1), true);
    assert.equal(nearest(0), -10);
    assert.equal(nearest(15), 20);
    assert.equal(nearest(100), 100);
    assert.equal(K.prepareNearest("all")(5), null);
    assert.deepEqual(K.complement(range), [{ from: 20, to: 350 }]);
    assert.deepEqual(K.complement([{ from: 100, to: 200 }]), [
      { from: 200, to: 460 },
    ]);
    assert.deepEqual(K.complement([]), [{ from: 0, to: 360 }]);
    assert.deepEqual(K.complement("all"), []);
    const holding = K.prepareHolding([{ from: 10, to: 20 }]);
    assert.deepEqual(holding(375), { from: 370, to: 380 });
    assert.equal(holding(25), null);
  });
});
