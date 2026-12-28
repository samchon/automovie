import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieConstructionLoft } from "@automovie/interface";

import { prepareLoftOutline } from "./prepareLoftOutline";

describe("prepareLoftOutline", () => {
  test("solves a smooth closed outline periodically in O(count) without repeating 61 extra knots (NM18)", () => {
    for (const count of [8, 16]) {
      let pointReads: number = 0;
      const phases: number[] = [];
      const knots: IAutoMovieConstructionLoft.IKnot[] = [];
      for (let i: number = 0; i < count; ++i) {
        // Non-uniform phases in [0, 1).
        const phase: number = (i + 0.15 * Math.sin((2 * Math.PI * i) / count)) / count;
        phases.push(i === 0 ? 0 : phase);
        const angle: number = 2 * Math.PI * phases[i]!;
        const pt: [number, number] = [0.2 * Math.cos(angle), 0.12 * Math.sin(angle)];
        knots.push({
          get point(): [number, number] {
            pointReads += 1;
            return pt;
          },
        });
      }
      const outline = prepareLoftOutline(knots, phases);
      // Must read each knot's point at most twice (once per coordinate or once total),
      // never count + 61 repeated times.
      assert.ok(
        pointReads <= 2 * count,
        `expected <= ${2 * count} knot point reads for N=${count}, got ${pointReads}`,
      );
      // Interpolates every knot in millimetres.
      for (let i: number = 0; i < count; ++i) {
        const [pt] = outline.at(phases[i]!, phases[i]!);
        const angle: number = 2 * Math.PI * phases[i]!;
        assert.ok(Math.abs(pt[0] - 200 * Math.cos(angle)) <= 1e-10);
        assert.ok(Math.abs(pt[1] - 120 * Math.sin(angle)) <= 1e-10);
      }
      // Exact C^2 periodicity across the seam (phase 0 vs phase 1, and wrapped phases).
      const [p0, d10, d20] = outline.at(0, 0);
      const [p1, d11, d21] = outline.at(1, 0);
      for (const k of [0, 1] as const) {
        assert.ok(Math.abs(p0[k] - p1[k]) <= 1e-10, `C0 seam ${k}`);
        assert.ok(Math.abs(d10[k] - d11[k]) <= 1e-9, `C1 seam ${k}`);
        assert.ok(Math.abs(d20[k] - d21[k]) <= 1e-8, `C2 seam ${k}`);
      }
      const [pw0, d1w0, d2w0] = outline.at(0.37, 0.37);
      const [pw1, d1w1, d2w1] = outline.at(1.37, 0.37);
      const [pw2, d1w2, d2w2] = outline.at(-0.63, 0.37);
      for (const k of [0, 1] as const) {
        assert.ok(Math.abs(pw0[k] - pw1[k]) <= 1e-10);
        assert.ok(Math.abs(pw0[k] - pw2[k]) <= 1e-10);
        assert.ok(Math.abs(d1w0[k] - d1w1[k]) <= 1e-9);
        assert.ok(Math.abs(d1w0[k] - d1w2[k]) <= 1e-9);
        assert.ok(Math.abs(d2w0[k] - d2w1[k]) <= 1e-8);
        assert.ok(Math.abs(d2w0[k] - d2w2[k]) <= 1e-8);
      }
    }
  });

  test("reads open arcs between corners on the side held by within", () => {
    const knots: IAutoMovieConstructionLoft.IKnot[] = [
      { point: [0, 0], corner: true },
      { point: [0.5, 0] },
      { point: [1, 0], corner: true },
      { point: [1, 1], corner: true },
      { point: [0, 1], corner: true },
    ];
    const phases: number[] = [0, 0.125, 0.25, 0.5, 0.75];
    const outline = prepareLoftOutline(knots, phases);
    assert.deepEqual(outline.corners, [0, 0.25, 0.5, 0.75]);
    const [pLeft, dLeft] = outline.at(0.25, 0.2);
    const [pRight, dRight] = outline.at(0.25, 0.3);
    assert.ok(Math.abs(pLeft[0] - 1000) <= 1e-10 && Math.abs(pLeft[1]) <= 1e-10);
    assert.ok(Math.abs(pRight[0] - 1000) <= 1e-10 && Math.abs(pRight[1]) <= 1e-10);
    // Approaching (1, 0) from (0, 0) moves in +X; leaving toward (1, 1) moves in +Y.
    assert.ok(dLeft[0] > 0 && Math.abs(dLeft[1]) <= 1e-9);
    assert.ok(Math.abs(dRight[0]) <= 1e-9 && dRight[1] > 0);
  });
});
