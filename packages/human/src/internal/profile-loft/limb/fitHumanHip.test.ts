import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitHumanHip } from "./fitHumanHip";
import { tapeHumanHip } from "./tapeHumanHip";

test("the girth is found for which the tape reads the hip", (): void => {
  // Two round thighs of a fixed distance: their tape grows more slowly than their girth.
  const tape = (girth: number): number => girth + 360 + 0.0001 * girth * girth;
  for (const hip of [800, 950, 1200]) assert.ok(Math.abs(tape(fitHumanHip(hip, tape)) - hip) <= 0.05);
});

test("a hip that no girth gives takes the nearest one and says so", (): void => {
  const drawn: number[] = [];
  const girth: number = fitHumanHip(900, (value) => 1000 + (value - 850) ** 2 / 100, (hip) => drawn.push(hip));
  assert.equal(drawn.length, 1);
  assert.ok(Math.abs(drawn[0]! - (1000 + (girth - 850) ** 2 / 100)) < 1e-9);
  // The first girth, 900 mm, already misses by 125 mm.
  assert.ok(drawn[0]! >= 1000 && drawn[0]! <= 1025);
});

test("the tape runs round both sides at its level", (): void => {
  const tube = (x: number, radius: number): AutoMovieVector3Tuple[][] => [0, 10, 20].map((y) =>
    Array.from({ length: 180 }, (_, i) => [x + radius * Math.cos(Math.PI * i / 90), y, radius * Math.sin(Math.PI * i / 90)]));
  // A band round two circles is one circumference and twice their distance.
  const both: number = tapeHumanHip(13, [tube(90, 80)]);
  assert.ok(Math.abs(both - (160 * Math.PI + 360)) < 0.1, `${both}`);
  // A trunk inside the band changes nothing.
  assert.ok(Math.abs(tapeHumanHip(13, [tube(90, 80), tube(0, 70)]) - both) < 1e-9);
});
