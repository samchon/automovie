import type { AutoMovieVector2Tuple, IAutoMovieConstructionLoft, IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IDrawnEnclosure } from "./IDrawnEnclosure";
import type { IDrawnLoop } from "./IDrawnLoop";
import { prepareDrawnLoop } from "./prepareDrawnLoop";

/** A ring of four knots, whose first knot is named. */
const ring = (radius: number): IAutoMovieConstructionLoft.IKnot[] => [
  { point: [radius, 0], mark: "a" },
  { point: [0, radius] },
  { point: [-radius, 0] },
  { point: [0, -radius] },
];

/** Three sections and a guide between the last two, which the last end reads beside itself. */
const LOOP: IAutoMovieConstructionLoft.ILoop = {
  name: "outer",
  sections: [
    { station: 0, outline: ring(0.05) },
    { station: 0.1, outline: ring(0.06) },
    { station: 0.2, outline: ring(0.09) },
  ],
  guides: [{ mark: "a", points: [{ station: 0.15, point: [0.1, 0] }] }],
};

/** The place of a cubic with the four controls at `u`. */
function bezier(controls: readonly AutoMovieVector2Tuple[], u: number): IAutoMovieVector2 {
  const v: number = 1 - u;
  const weights: readonly number[] = [v * v * v, 3 * u * v * v, 3 * u * u * v, u * u * u];
  return {
    x: controls.reduce((sum, [x], i) => sum + weights[i]! * x, 0),
    y: controls.reduce((sum, [, y], i) => sum + weights[i]! * y, 0),
  };
}

test("an enclosure holds the places and slopes of every line of its interval at both ends", (): void => {
  const drawn: IDrawnLoop | string = prepareDrawnLoop(LOOP);
  assert.ok(typeof drawn !== "string");
  for (const end of ["first", "last"] as const) {
    const station: number = end === "first" ? drawn.marks[0]! : drawn.marks.at(-1)!;
    for (const [k, from] of drawn.knots.entries()) {
      const to: number = drawn.knots[k + 1] ?? drawn.knots[0]! + 1;
      const enclosed: IDrawnEnclosure = drawn.enclose(end, from, to);
      // Only the last end has the guide's station beside it.
      if (end === "first") assert.equal(enclosed.radius, 0);
      for (let i: number = 0; i <= 8; ++i) {
        const line: ReturnType<typeof drawn.line> = drawn.line((from + (to - from) * (i / 8)) % 1);
        const place: IAutoMovieVector2 = line(station);
        const slope: IAutoMovieVector2 = line.slope(station);
        const held: IAutoMovieVector2 = bezier(enclosed.place, i / 8);
        const lean: IAutoMovieVector2 = bezier(enclosed.drift, i / 8);
        assert.ok(Math.hypot(held.x - place.x, held.y - place.y) <= 1e-12, `${end} place at ${from} ${i}`);
        assert.ok(Math.hypot(lean.x - slope.x, lean.y - slope.y) <= enclosed.radius + 1e-12, `${end} slope at ${from} ${i}`);
      }
    }
  }
});

test("the box about a guided mark narrows with its interval", (): void => {
  const drawn: IDrawnLoop | string = prepareDrawnLoop(LOOP);
  assert.ok(typeof drawn !== "string");
  const [from, to] = [drawn.knots[0]!, drawn.knots[1]!];
  const whole: number = drawn.enclose("last", from, to).radius;
  const part: number = drawn.enclose("last", from, from + (to - from) / 16).radius;
  assert.ok(whole > 0);
  assert.ok(part < whole / 4, `${part} beside ${whole}`);
});
