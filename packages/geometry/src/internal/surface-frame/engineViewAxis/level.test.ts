import assert from "node:assert/strict";
import { test } from "vitest";

import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { level } from "./level";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";

const near = (actual: readonly number[], expected: readonly number[]): boolean =>
  actual.every((value: number, index: number): boolean => Math.abs(value - expected[index]!) < 1e-12);
// x = s and z = 5 through two knots: a natural cubic through two points is linear.
const axis = (): IAutoMovieViewAxis.IAxis =>
  requireGeometryValue(level(
    {
      knots: [
        { site: "x.low", station: 0, value: 0 },
        { site: "x.high", station: 2, value: 2 },
      ],
    },
    {
      knots: [
        { site: "z.low", station: 0, value: 5 },
        { site: "z.high", station: 2, value: 5 },
      ],
    },
  ));

void test("keeps u = +X and v = +Z with the origin on the drifting path", (): void => {
  const frame: IAutoMovieLoftSectionFrame = axis().at(1);
  assert.ok(near(frame.origin, [1, 1, 5]));
  assert.deepEqual(frame.u, [1, 0, 0]);
  assert.deepEqual(frame.v, [0, 0, 1]);
});

void test("keeps the authored jets of an origin outline", (): void => {
  // Resting at both ends, the quintic is the step 10u^3 - 15u^4 + 6u^5, which is
  // 0.103515625 at a quarter. Without the jets the outline would be a line.
  const still = { first: 0, second: 0 };
  const eased: IAutoMovieViewAxis.IAxis = requireGeometryValue(level(
    {
      knots: [
        { site: "x.low", station: 0, value: 0, jet: still },
        { site: "x.high", station: 8, value: 2, jet: still },
      ],
    },
    { knots: [{ site: "z.low", station: 0, value: 0 }, { site: "z.high", station: 8, value: 8 }] },
  ));
  assert.ok(near(eased.at(2).origin, [2 * 0.103515625, 2, 2]));
  assert.ok(near(eased.jet!(8)!.first.origin, [0, 1, 1]));
});

void test("differentiates the origin with a unit height rate", (): void => {
  const jet: IAutoMovieViewAxisJet.IJet | null = axis().jet!(1);
  assert.ok(near(jet!.first.origin, [1, 1, 0]));
  assert.ok(near(jet!.second.origin, [0, 0, 0]));
});
