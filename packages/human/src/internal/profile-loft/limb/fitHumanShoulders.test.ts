import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitHumanShoulders } from "./fitHumanShoulders";
import { tapeHumanShoulders } from "./tapeHumanShoulders";
import { topHumanSkin } from "./topHumanSkin";

test("the upper back is found over which the tape reads the shoulders", (): void => {
  const tape = (back: number): number => 380 + 40 * back + 40 * back * back;
  for (const width of [373, 380, 384, 392]) {
    const told: number[] = [];
    const back: number = fitHumanShoulders(width, tape, (drawn) => told.push(drawn));
    assert.ok(Math.abs(tape(back) - width) <= 0.1, `${width}`);
    assert.deepEqual(told, []);
  }
  assert.equal(fitHumanShoulders(380, tape), 0);
});

test("shoulders that no upper back gives take the nearest one and say so", (): void => {
  const tape = (back: number): number => 380 + 40 * back;
  for (const [width, drawn] of [[450, 390], [300, 370]] as const) {
    const told: number[] = [];
    fitHumanShoulders(width, tape, (one) => told.push(one));
    assert.equal(told.length, 1);
    assert.ok(Math.abs(told[0]! - drawn) < 1e-9);
  }
});

/** An oval column with a level top, whose first points lie on the midline of the back. */
function column(half: number, depth: number, top: number, bottom: number): AutoMovieVector3Tuple[][] {
  const ring = (y: number, share: number): AutoMovieVector3Tuple[] => Array.from({ length: 720 }, (_, i) => {
    const turn: number = Math.PI * (i / 360 - 0.5);
    return [share * half * Math.cos(turn), y, share * depth * Math.sin(turn)];
  });
  return [ring(bottom, 1), ring(top, 1), ring(top, 0)];
}

test("the tape runs from the skin over both acromia round the back", (): void => {
  const [half, depth, side]: readonly [number, number, number] = [200, 60, 150];
  const trunk: AutoMovieVector3Tuple[][] = column(half, depth, 1400, 1200);
  assert.ok(Math.abs(topHumanSkin([trunk], [side, 3])! - 1400) < 1e-9);
  assert.equal(topHumanSkin([trunk], [250, 3]), null);
  // At the height of the top the tape goes back from each point to the hinder edge and follows it.
  const edge = (x: number): number => depth * Math.sqrt(1 - (x / half) ** 2);
  let asked: number = 2 * edge(side);
  for (let x: number = -side; x < side; ++x) asked += Math.hypot(1, edge(x + 1) - edge(x));
  const read: number = tapeHumanShoulders(trunk, column(1, 1, 1000, 900), [side, 0], 1399.999);
  // The tape begins beside the last point of the sketch, at most one step of 1.8 mm from the edge.
  assert.ok(Math.abs(read - asked) < 2, `${read} is not ${asked}`);
});
