import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IOuterSwivelRead } from "./IOuterSwivelRead";
import { prepareOuterBounds } from "./prepareOuterBounds";

// The sinusoid a + b cos s + c sin s at swivel s, degrees.
function value(f: IAutoMovieSwivelArcs.ISinusoid, degrees: number): number {
  const s: number = (degrees * Math.PI) / 180;
  return f.a + f.b * Math.cos(s) + f.c * Math.sin(s);
}

// A bound set admits a swivel where no bound is positive.
function admits(bounds: IAutoMovieSwivelArcs.ISinusoid[], degrees: number): boolean {
  return bounds.every((f: IAutoMovieSwivelArcs.ISinusoid): boolean => value(f, degrees) <= 1e-12);
}

// The outer angle reads atan2(sin s, cos s), so it equals the swivel.
const READ: IOuterSwivelRead = { type: "outer", x: { a: 0, b: 1, c: 0 }, y: { a: 0, b: 0, c: 1 }, turn: 1 };

describe("prepareOuterBounds", () => {
  test("admits the angles between the range's ends", () => {
    const bounds = prepareOuterBounds(-20, 40, false, 1)(READ);
    for (const [degrees, admitted] of [[0, true], [-19, true], [39, true], [-21, false], [41, false]] as const)
      assert.equal(admits(bounds, degrees), admitted, `swivel ${degrees}`);
  });

  test("negates the range for a mirrored turn", () => {
    const bounds = prepareOuterBounds(-20, 40, false, -1)(READ);
    for (const [degrees, admitted] of [[-39, true], [19, true], [21, false], [-41, false]] as const)
      assert.equal(admits(bounds, degrees), admitted, `swivel ${degrees}`);
  });

  test("flips both bounds for the alternate branch", () => {
    const straight = prepareOuterBounds(-20, 40, false, 1)(READ);
    const alternate = prepareOuterBounds(-20, 40, true, 1)(READ);
    for (const [index, f] of alternate.entries())
      for (const degrees of [-60, 0, 75]) assert.ok(Math.abs(value(f, degrees) + value(straight[index]!, degrees)) <= 1e-12);
  });

  test("bounds nothing for a range wider than a half turn", () => {
    assert.deepEqual(prepareOuterBounds(-100, 100, false, 1)(READ), []);
  });
});
