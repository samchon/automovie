import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { roundHumanSection } from "./roundHumanSection";

const [ACROSS, AHEAD]: [number, number] = [140, 100];

const draw = (square: number): [number, number][] => Array.from({ length: 360 }, (_, i) => {
  const turn: number = i * Math.PI / 180;
  const radius: number = roundHumanSection(square)(Math.cos(turn) / ACROSS, Math.sin(turn) / AHEAD, 1 - Math.cos(4 * turn));
  return [radius * Math.cos(turn), radius * Math.sin(turn)];
});
const long = (points: readonly (readonly [number, number])[]): number =>
  points.reduce((sum, [x, y], i) => sum + Math.hypot(x - points.at(i - 1)![0], y - points.at(i - 1)![1]), 0);

describe("the outline of a section", (): void => {
  test.each([-0.2, 0, 0.1, 0.2, 0.35])("keeps its breadth and depth with corners of %s", (square): void => {
    const points: [number, number][] = draw(square);
    assert.ok(Math.abs(Math.max(...points.map(([x]) => x)) - ACROSS) < 1e-9);
    assert.ok(Math.abs(Math.max(...points.map(([, y]) => y)) - AHEAD) < 1e-9);
  });

  test("stands out by its share where both axes count alike", (): void => {
    for (const square of [0.05, 0.2, 0.35])
      assert.ok(Math.abs(roundHumanSection(square)(0.01, 0.01, 2) / roundHumanSection(0)(0.01, 0.01, 2) - 1 - square) < 1e-12);
    assert.ok(Math.abs(roundHumanSection(-0.2)(0.01, 0.01, 2) / roundHumanSection(0)(0.01, 0.01, 2) - 0.8) < 1e-12);
  });

  test("grows with its corners all the way, and passes over an ellipse without a jump", (): void => {
    const tapes: number[] = [-1e-6, 1e-6, 0.1, 0.2, 0.3, 0.35].map((square) => long(draw(square)));
    assert.ok(tapes[1]! - tapes[0]! < 1e-3);
    for (let i: number = 1; i < tapes.length; ++i) assert.ok(tapes[i]! > tapes[i - 1]!);
  });
});
