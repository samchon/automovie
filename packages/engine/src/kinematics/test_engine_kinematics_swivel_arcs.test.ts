import { AutoMovieEngineSwivelArcs } from "@automovie/engine";
import type { IAutoMovieSwivelArcs } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_swivel_arcs(): void {
  function near(x: number, y: number): boolean {
    return Math.abs(x - y) <= 1e-12;
  }
  const cos: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 1, c: 0 };
  const sin: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 0, c: 1 };

  // 1.
  assert.deepEqual(
    AutoMovieEngineSwivelArcs.fitted(3, 1, -1),
    {
    a: 1,
    b: 2,
    c: 0,
},
    "fitted",
  );
  assert.deepEqual(
    AutoMovieEngineSwivelArcs.scaled({ a: 1, b: 2, c: 3 }, 2),
    {
    a: 2,
    b: 4,
    c: 6,
},
    "scaled",
  );
  assert.deepEqual(
    AutoMovieEngineSwivelArcs.combined({ a: 1, b: 0, c: 0 }, 1, { a: 0, b: 1, c: 1 }, 2),
    { a: 1, b: 2, c: 2 },
    "combined",
  );

  // 2.
  const above = AutoMovieEngineSwivelArcs.above(cos, 0.5);
  assert.ok(
    above !== null &&
    above !== "all" &&
    near(above.from, -60) &&
    near(above.to, 60),
    "above",
  );
  assert.deepEqual(
    [
    AutoMovieEngineSwivelArcs.above(cos, -2),
    AutoMovieEngineSwivelArcs.above(cos, 1),
],
    ["all", null],
    "all and none",
  );

  // 3.
  assert.deepEqual(
    [
    AutoMovieEngineSwivelArcs.least(sin),
    AutoMovieEngineSwivelArcs.least({ a: 4, b: 0, c: 0 }),
],
    [-90, null],
    "least",
  );
  const lowest = AutoMovieEngineSwivelArcs.prepareLowest(cos);
  assert.ok(near(lowest(-30, 30), Math.cos(Math.PI / 6)), "lowest ends");
  assert.deepEqual([lowest(90, 270), lowest(0, 400)], [-1, -1], "lowest trough");

  // 4.
  const roots: number[] = AutoMovieEngineSwivelArcs.roots(cos);
  assert.ok(roots.length === 2 && near(roots[0]!, 270) && near(roots[1]!, 90), "roots");
  assert.deepEqual(
    [
    AutoMovieEngineSwivelArcs.roots({ a: 1, b: 1, c: 0 }),
    AutoMovieEngineSwivelArcs.roots({ a: 2, b: 1, c: 0 }),
    AutoMovieEngineSwivelArcs.roots({ a: 0, b: 0, c: 0 }),
],
    [[180], [], []],
    "tangent and none",
  );

  // 5.
  const M = AutoMovieEngineSwivelArcs.union([
    { from: 350, to: 370 },
    { from: 5, to: 20 },
  ]);
  assert.deepEqual(
    M,
    [
    { from: -355, to: -340 },
    { from: -10, to: 20 },
    { from: 350, to: 380 },
    { from: 710, to: 730 },
],
    "union",
  );
  assert.deepEqual(
    AutoMovieEngineSwivelArcs.union([
    { from: 0, to: 10 },
    { from: 10, to: 20 },
]),
    [
    { from: -360, to: -340 },
    { from: 0, to: 20 },
    { from: 360, to: 380 },
],
    "touching arcs merge",
  );
  assert.deepEqual(
    AutoMovieEngineSwivelArcs.union([
    { from: 0, to: 200 },
    { from: 190, to: 370 },
]),
    "all",
    "every swivel",
  );
  const lifted: number = 2 ** 62 - 3 * 512;
  assert.deepEqual(
    AutoMovieEngineSwivelArcs.union([{ from: lifted, to: lifted + 512 }]),
    "all",
    "an exact closed turn remains covered after a large lift",
  );

  // 6.
  const covers = AutoMovieEngineSwivelArcs.prepareCovers(M);
  assert.deepEqual(
    [
    covers(355, 365),
    covers(715, 718),
    covers(25, 30),
    AutoMovieEngineSwivelArcs.prepareCovers("all")(0, 1),
],
    [true, true, false, true],
    "covers",
  );

  // 7.
  const nearest = AutoMovieEngineSwivelArcs.prepareNearest(M);
  assert.deepEqual(
    [
    nearest(0),
    nearest(15),
    nearest(100),
    AutoMovieEngineSwivelArcs.prepareNearest("all")(5),
],
    [-10, 20, 100, null],
    "nearest",
  );

  // 8.
  assert.deepEqual(
    AutoMovieEngineSwivelArcs.complement(M),
    [
    { from: 20, to: 350 },
],
    "complement",
  );
  assert.deepEqual(
    AutoMovieEngineSwivelArcs.complement([]),
    [{ from: 0, to: 360 }],
    "complement empty",
  );
  assert.deepEqual(AutoMovieEngineSwivelArcs.complement("all"), [], "complement all");
  assert.deepEqual(
    AutoMovieEngineSwivelArcs.complement([{ from: 100, to: 200 }]),
    [{ from: 200, to: 460 }],
    "complement across",
  );

  // 9.
  const holding = AutoMovieEngineSwivelArcs.prepareHolding([
    { from: 10, to: 20 },
  ]);
  assert.deepEqual([holding(375), holding(25)], [{ from: 370, to: 380 }, null], "holding");
}
