import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { roundHumanSection } from "./roundHumanSection";

const [ACROSS, AHEAD]: [number, number] = [140, 100];

const draw = (square: number): [number, number][] => Array.from({ length: 360 }, (_, i) => {
  const turn: number = i * Math.PI / 180;
  const radius: number = roundHumanSection(square)(AutoMovieGeometryMath.cos(turn) / ACROSS, AutoMovieGeometryMath.sin(turn) / AHEAD);
  return [radius * AutoMovieGeometryMath.cos(turn), radius * AutoMovieGeometryMath.sin(turn)];
});
const long = (points: readonly (readonly [number, number])[]): number =>
  points.reduce((sum, [x, y], i) => sum + AutoMovieGeometryMath.hypot(x - points.at(i - 1)![0], y - points.at(i - 1)![1]), 0);

describe("the outline of a section", (): void => {
  test.each([-0.2, 0, 0.1, 0.2, 0.35])("keeps its breadth and depth with corners of %s", (square): void => {
    const points: [number, number][] = draw(square);
    assert.ok(Math.abs(Math.max(...points.map(([x]) => x)) - ACROSS) < 1e-9);
    assert.ok(Math.abs(Math.max(...points.map(([, y]) => y)) - AHEAD) < 1e-9);
  });

  test("stands out by its share where both axes count alike", (): void => {
    for (const square of [-0.2, 0.05, 0.2, 0.35])
      assert.ok(Math.abs(roundHumanSection(square)(0.01, 0.01) / roundHumanSection(0)(0.01, 0.01) - 1 - square) < 1e-12);
  });

  test("stands in the same way however broad the section is", (): void => {
    const share = (across: number, ahead: number): number => roundHumanSection(-0.2)(across, ahead) / roundHumanSection(0)(across, ahead);
    for (const [across, ahead] of [[3, 4], [4, 3], [1, 5]] as const)
      assert.ok(Math.abs(share(across, ahead) - share(across / 7, ahead / 7)) < 1e-12 && share(across, ahead) > 0.8);
    // Nowhere farther in than where both axes count alike, on a section twice as broad as deep too.
    const least: number = Math.min(...Array.from({ length: 91 }, (_, i) => share(AutoMovieGeometryMath.cos(i * Math.PI / 180) / 2, AutoMovieGeometryMath.sin(i * Math.PI / 180))));
    assert.ok(Math.abs(least - 0.8) < 1e-3, `${least}`);
  });

  test("grows with its corners all the way, and passes over an ellipse without a jump", (): void => {
    const tapes: number[] = [-1e-6, 1e-6, 0.1, 0.2, 0.3, 0.35].map((square) => long(draw(square)));
    assert.ok(tapes[1]! - tapes[0]! < 1e-3);
    for (let i: number = 1; i < tapes.length; ++i) assert.ok(tapes[i]! > tapes[i - 1]!);
  });
});
