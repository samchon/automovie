import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitHumanHip } from "./fitHumanHip";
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
