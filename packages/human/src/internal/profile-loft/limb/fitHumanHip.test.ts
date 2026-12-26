import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitHumanHip } from "./fitHumanHip";
import { fitHumanHipLayout } from "./fitHumanHipLayout";
import type { HumanHipSizes } from "./HumanHipSizes";
import type { IHumanHipFit } from "./IHumanHipFit";
import { readHumanHip } from "./readHumanHip";

/** A hip whose tape, breadth and depth all follow each of the three sizes. */
const draw = ({ girth, ratio, square }: IHumanHipFit): HumanHipSizes => {
  const [breadth, depth]: [number, number] = [60 + 0.6 * girth / (1 + ratio), 0.5 * girth * ratio / (1 + ratio)];
  return [1.6 * (breadth + depth) * (1 + square / 2), breadth, depth];
};

test("the tape, the breadth and the depth are found at once", (): void => {
  for (const goal of [{ girth: 950, ratio: 1, square: 0 }, { girth: 900, ratio: 0.9, square: 0.05 }, { girth: 1050, ratio: 1.1, square: -0.06 }]) {
    const asked: HumanHipSizes = draw(goal);
    const drawn: HumanHipSizes = draw(fitHumanHip(asked, draw));
    [0.05, 0.5, 0.5].forEach((tolerance, k) => assert.ok(Math.abs(drawn[k]! - asked[k]!) <= tolerance, `${drawn} is not ${asked}`));
  }
});

test("a hip that no sections give keeps the tape and the sections of the form", (): void => {
  const fit: IHumanHipFit = fitHumanHip([950, 200, 400], draw);
  assert.deepEqual([fit.ratio, fit.square], [1, 0]);
  assert.ok(Math.abs(draw(fit)[0] - 950) <= 0.05);
});

test("a hip at the ratio limit keeps its best admissible callipers", (): void => {
  // The broadest admissible change brings the breadth from 365 to 352 mm.
  // The tape and depth already agree. No further step can reach 350 mm.
  const solved = fitHumanHipLayout([950, 350, 240], (fit) => {
    const change: number = fit.ratio - 1;
    const breadth: number = 365 + change * (change >= 0 ? 1 / 0.03 : 13 / 0.45);
    return { sizes: [fit.girth, breadth, 240 + 100 * fit.square], value: fit };
  });
  assert.ok(Math.abs(solved.sizes[0] - 950) <= 0.05);
  assert.ok(Math.abs(solved.sizes[1] - 352) <= 0.5, String(solved.sizes));
  assert.ok(Math.abs(solved.sizes[2] - 240) <= 0.5);
  assert.deepEqual(solved.fit, solved.value);
});

test("a hip that no girth gives takes the nearest one and says so", (): void => {
  const told: number[] = [];
  const tape = (girth: number): number => 1000 + (girth - 850) ** 2 / 100;
  const { girth }: IHumanHipFit = fitHumanHip([900, 350, 240], (own) => [tape(own.girth), 300, 200], (hip) => told.push(hip));
  assert.equal(told.length, 1);
  assert.ok(Math.abs(told[0]! - tape(girth)) < 1e-9);
  // The first girth, 900 mm, already misses by 125 mm.
  assert.ok(told[0]! >= 1000 && told[0]! <= 1025);
});

test("the tape runs round both sides at its level", (): void => {
  const tube = (x: number, radius: number): AutoMovieVector3Tuple[][] => [0, 10, 20].map((y) =>
    Array.from({ length: 180 }, (_, i) => [x + radius * Math.cos(Math.PI * i / 90), y, radius * Math.sin(Math.PI * i / 90)]));
  // A band round two circles is one circumference and twice their distance.
  const [both, breadth, depth]: HumanHipSizes = readHumanHip(13, [tube(90, 80)]);
  assert.ok(Math.abs(breadth - 340) < 0.1 && Math.abs(depth - 160) < 0.1);
  assert.ok(Math.abs(both - (160 * Math.PI + 360)) < 0.1, `${both}`);
  // A trunk inside the band changes nothing.
  assert.ok(Math.abs(readHumanHip(13, [tube(90, 80), tube(0, 70)])[0] - both) < 1e-9);
});

test("the tape runs round offset thighs only once", (): void => {
  const thigh = (offset: number): AutoMovieVector3Tuple[][] => [0, 10].map((y) => [
    [50, y, offset - 10], [70, y, offset - 10], [70, y, offset + 10], [50, y, offset + 10],
  ]);
  const [tape, breadth, depth] = readHumanHip(5, [thigh(0)], [thigh(50)]);
  // The two bridges run 120 mm across and 50 mm forward, so each is 130 mm.
  assert.equal(breadth, 140);
  assert.equal(depth, 70);
  assert.equal(tape, 2 * 130 + 4 * 20);
});

test("fitHumanHipLayout returns the accepted candidate without rebuilding and reuses initial FORM on fallback", (): void => {
  // 1. Converging Broyden fit returns the exact already-built candidate object (no duplicate build).
  const goal: IHumanHipFit = { girth: 900, ratio: 0.9, square: 0.05 };
  const asked: HumanHipSizes = draw(goal);
  const built: { readonly id: number; readonly fit: IHumanHipFit }[] = [];
  const solved = fitHumanHipLayout(asked, (fit) => {
    const value = { id: built.length, fit };
    built.push(value);
    return { sizes: draw(fit), value };
  });
  assert.equal(solved.value, built[solved.value.id]);
  assert.deepEqual(solved.fit, solved.value.fit);
  assert.deepEqual(solved.sizes, draw(solved.fit));
  assert.deepEqual(solved.fit, fitHumanHip(asked, draw));

  // 2. Fallback reuses the initial FORM evaluation instead of evaluating (asked[0], 1, 0) twice.
  const seenFallback: IHumanHipFit[] = [];
  const fallback = fitHumanHipLayout([950, 200, 400], (fit) => {
    seenFallback.push(fit);
    return { sizes: draw(fit), value: { fit, step: seenFallback.length } };
  });
  assert.equal(seenFallback.filter((f) => f.girth === 950 && f.ratio === 1 && f.square === 0).length, 1);
  assert.deepEqual(fallback.fit, fallback.value.fit);
  assert.deepEqual(fallback.sizes, draw(fallback.fit));
  assert.deepEqual(fallback.fit, fitHumanHip([950, 200, 400], draw));

  // 3. Unreachable tape carries the exact best secant candidate.
  const told: number[] = [];
  const tape = (girth: number): number => 1000 + (girth - 850) * (girth - 850) / 100;
  const seenMiss: { readonly fit: IHumanHipFit; readonly sizes: HumanHipSizes }[] = [];
  const nearest = fitHumanHipLayout([900, 350, 240], (fit) => {
    const sizes: HumanHipSizes = [tape(fit.girth), 300, 200];
    const value = { fit, sizes };
    seenMiss.push(value);
    return { sizes, value };
  }, (hip) => told.push(hip));
  assert.equal(told.length, 1);
  assert.ok(seenMiss.includes(nearest.value));
  assert.deepEqual(nearest.fit, nearest.value.fit);
  assert.deepEqual(nearest.sizes, nearest.value.sizes);
  assert.ok(Math.abs(told[0]! - nearest.sizes[0]) < 1e-9);
});

test("fitHumanHipLayout retains the best admissible multivariate candidate on stagnation", (): void => {
  // Smooth target with a 0.7 mm depth floor that sits just above CALLIPER (0.5 mm)
  // so Broyden improves breadth/depth substantially and then stagnates inside bounds.
  const goal: IHumanHipFit = { girth: 940, ratio: 1.12, square: 0.04 };
  const asked: HumanHipSizes = draw(goal);
  const noisy = (fit: IHumanHipFit): HumanHipSizes => {
    const [tape, breadth, depth] = draw(fit);
    const depthGap: number = depth - asked[2];
    const flooredDepth: number = asked[2] + (Math.abs(depthGap) < 0.7 ? (depthGap >= 0 ? 0.7 : -0.7) : depthGap);
    return [tape, breadth, flooredDepth];
  };
  const solved = fitHumanHipLayout(asked, (fit) => ({ sizes: noisy(fit), value: fit }));
  // Must retain the improved multivariate fit rather than discarding ratio/square back to [1, 0].
  assert.ok(Math.abs(solved.fit.ratio - 1) > 0.05, `expected multivariate ratio, got ${solved.fit.ratio}`);
  assert.ok(Math.abs(solved.sizes[0] - asked[0]) < 0.5, `tape error ${solved.sizes[0] - asked[0]}`);
  assert.ok(Math.abs(solved.sizes[1] - asked[1]) < 2.0, `breadth error ${solved.sizes[1] - asked[1]}`);
  assert.ok(Math.abs(solved.sizes[2] - asked[2]) < 2.0, `depth error ${solved.sizes[2] - asked[2]}`);
});
