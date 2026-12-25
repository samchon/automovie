import { nclose } from "@automovie/config";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bowLimbCurve } from "./bowLimbCurve";

/** The value of arithmetic over plain numbers. */
function value(measure: IAutoMovieModelDeclaration.IBind<number, string>): number {
  if (typeof measure === "number") return measure;
  if (!("operator" in measure)) throw new Error("No dimension is read here.");
  const a: number = value(measure.left);
  const b: number = value(measure.right);
  switch (measure.operator) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return a / b;
    default:
      throw new Error(`No limb is measured by ${measure.operator}.`);
  }
}

test("bends a limb whose root keeps square to the string at brace and at full draw", (): void => {
  const half: number = 0.86;
  const brace: number = 0.2;
  const drawn: number = 0.71;
  for (const root of [undefined, 0.3]) {
    const curve = bowLimbCurve<string>(half, brace, drawn, root);
    const reach: number = half - (root ?? 0);
    for (const places of [curve.braced, curve.drawn]) {
      const tip = places.at(-1)!;
      assert.ok(nclose(value(tip.out), reach, 1e-12));
      assert.ok(nclose(value(tip.back), brace, 1e-12));
    }
    // The turn of the hinge that keeps the string's half length, found by halving.
    const chord: number = Math.hypot(reach, brace);
    const rest: number = Math.atan2(brace, reach);
    let low: number = rest;
    let high: number = Math.PI / 2;
    for (let i: number = 0; i < 60; ++i) {
      const angle: number = (low + high) / 2;
      const string: number = Math.hypot(
        (root ?? 0) + chord * Math.cos(angle),
        drawn - chord * Math.sin(angle),
      );
      if (string > half) low = angle;
      else high = angle;
    }
    // The slope at the root in the limb's own frame is undone by that turn.
    const slope = (places: typeof curve.drawn): number => {
      const [first, second] = places.slice(1, 3).map(({ out, back }) => value(back) / value(out));
      return Math.atan(2 * first! - second!);
    };
    assert.ok(nclose(slope(curve.braced), 0, 1e-12));
    assert.ok(Math.abs(slope(curve.drawn) + low - rest) < (2 * Math.PI) / 180);
  }
});
