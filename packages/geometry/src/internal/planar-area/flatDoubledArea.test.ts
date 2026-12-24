import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { flatDoubledArea } from "./flatDoubledArea";
import { measureDoubledPlanarArea } from "./measureDoubledPlanarArea";

const turned = (ring: number[][], size: number, turn: number, away: number): { x: number; y: number }[] =>
  ring.map(([x, y]) => ({
    x: size * (away + x! * Math.cos(turn) - y! * Math.sin(turn)),
    y: size * (away + x! * Math.sin(turn) + y! * Math.cos(turn)),
  }));

describe("flatDoubledArea", (): void => {
  test("holds the area of a line and not that of a sliver, at any size, turn and place", (): void => {
    for (const size of [1e-6, 1, 1e6])
      for (const away of [0, 100])
        for (let turn: number = 0; turn < 6; turn += 0.37) {
          const line = turned([[0, 0], [1, 0], [3, 0], [2, 0]], size, turn, away);
          assert.ok(Math.abs(measureDoubledPlanarArea(line)) <= flatDoubledArea(line, "x", "y"));
          const sliver = turned([[0, 0], [3, 0], [3, 1e-10], [0, 1e-10]], size, turn, away);
          assert.ok(Math.abs(measureDoubledPlanarArea(sliver)) > flatDoubledArea(sliver, "x", "y"));
        }
  });

  test("is zero for one place", (): void => {
    assert.equal(flatDoubledArea([[3, 4]], 0, 1), 0);
    assert.equal(flatDoubledArea([] as [number, number][], 0, 1), 0);
  });
});
