import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanMouthJawShareLaw } from "../head/mouth-prior/IHumanMouthJawShareLaw";
import { humanMouthJawShare } from "./humanMouthJawShare";

/** A generic law of the jaw's share, of the law's order and no specimen's values. */
const LAW: IHumanMouthJawShareLaw = {
  lower: 0.9,
  reach: 3,
  border: -0.3,
  lift: 0.2,
  rise: 0.1,
  turn: 0.3,
  neck: 0.4,
  upper: 0.05,
  cheek: 0.5,
};
const ASPECT: number = 2;

/** A place on the face, well above the floor under the jaw. */
const face = (u: number, v: number): { u: number; v: number; below: number; ahead: number } => ({
  u,
  v,
  below: -1,
  ahead: 1,
});

describe("humanMouthJawShare", (): void => {
  test("jumps across the slit by the lips' difference times sqrt(1 - u^2)", (): void => {
    for (const u of [0, 0.25, 0.5, 0.75, 0.9, 0.99]) {
      const above: number = humanMouthJawShare(LAW, face(u, 0), ASPECT, 1);
      const below: number = humanMouthJawShare(LAW, face(u, 0), ASPECT, -1);
      const lips: number = LAW.lower * Math.exp(-((u / LAW.reach) ** 2)) - LAW.upper;
      assert.ok(Math.abs(below - above - lips * Math.sqrt(1 - u * u)) < 1e-12, `u ${u}`);
    }
  });

  test("closes at the commissure and is continuous beyond it", (): void => {
    const across = (u: number, v: number): number =>
      Math.abs(
        humanMouthJawShare(LAW, face(u, v), ASPECT, 1) - humanMouthJawShare(LAW, face(u, -v), ASPECT, -1),
      );
    for (const u of [1, 1.2, 2, 4]) assert.ok(across(u, 0) < 1e-12, `u ${u} on the line`);
    // Beyond the commissure the field is smooth; at it, it opens as the square
    // root of the distance, as a cut's harmonic field does at its tip.
    for (const u of [1.2, 2, 4]) assert.ok(across(u, 1e-9) < 1e-6, `u ${u} across the line`);
    for (const v of [1e-4, 1e-6, 1e-8]) assert.ok(across(1, v) < Math.sqrt(ASPECT * v), `commissure at ${v}`);
  });

  test("holds the face's share down to the border under the floor, then falls toward none", (): void => {
    for (const u of [0, 0.5, 1.5])
      for (const ahead of [0, 0.5, 1]) {
        const border: number = LAW.border + LAW.lift * ahead - LAW.rise * u * u;
        // Far below the slit, where the lips' field has all but left.
        const at = (below: number): number =>
          humanMouthJawShare(LAW, { u, v: -40, below, ahead }, ASPECT, -1);
        const full: number = at(border - 1);
        assert.ok(Math.abs(at(border - 0.5) - full) < 1e-12, `u ${u} ahead ${ahead} above the border`);
        assert.ok(Math.abs(at(border) - full) < 1e-12, `u ${u} ahead ${ahead} at the border`);
        let last: number = full;
        for (let below: number = border; below <= border + 4; below += 0.05) {
          const share: number = at(below);
          assert.ok(share <= last + 1e-15, `u ${u} ahead ${ahead} falls at ${below}`);
          last = share;
        }
        assert.ok(last < 1e-3 * full, `u ${u} ahead ${ahead} fades down the neck`);
      }
  });

  test("stays within 0 and 1", (): void => {
    for (let u: number = 0; u <= 4; u += 0.125)
      for (let v: number = -2; v <= 1; v += 0.0625)
        for (const below of [-1, -0.2, 0, 0.3, 1])
          for (const ahead of [-0.5, 0, 1])
            for (const side of [1, -1] as const) {
              const share: number = humanMouthJawShare(LAW, { u, v, below, ahead }, ASPECT, side);
              assert.ok(share >= 0 && share <= 1, `u ${u} v ${v} below ${below} ahead ${ahead} side ${side}`);
            }
  });
});
