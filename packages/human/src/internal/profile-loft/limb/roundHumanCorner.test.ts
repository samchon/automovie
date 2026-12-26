import assert from "node:assert/strict";
import { test } from "vitest";

import { roundHumanCorner } from "./roundHumanCorner";

/** Way from the middle of a box of 80 by 100 to its rounded outline. */
const wayOf = (turn: number, power: number): number => {
  const [cos, sin]: [number, number] = [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180)];
  return roundHumanCorner(turn === 90 ? Infinity : 80 / cos, turn === 0 ? Infinity : 100 / sin, power);
};

test("with a power of 2 the corner between two straight sides is an ellipse", (): void => {
  for (const turn of [0, 5, 20, 45, 70, 90]) {
    const [cos, sin]: [number, number] = [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180)];
    assert.ok(Math.abs(wayOf(turn, 2) - 1 / Math.hypot(cos / 80, sin / 100)) < 1e-9, `${turn}: ${wayOf(turn, 2)}`);
  }
});

test("a greater power takes it nearer to both sides and never past them", (): void => {
  for (const turn of [5, 20, 45, 70]) {
    const side: number = Math.min(80 / Math.cos(turn * Math.PI / 180), 100 / Math.sin(turn * Math.PI / 180));
    const ways: number[] = [2, 4, 9].map((power) => wayOf(turn, power));
    ways.forEach((way, i) => assert.ok(way < side && (i === 0 || way > ways[i - 1]!), ways.join(" ")));
  }
});
