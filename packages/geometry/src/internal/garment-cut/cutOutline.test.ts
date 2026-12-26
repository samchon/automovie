import assert from "node:assert/strict";
import { test } from "vitest";

import { planarRingFailure } from "../planar-region/planarRingFailure";
import { cutOutline } from "./cutOutline";

test("a subdivided sloping hem keeps its offset and station order", () => {
  const hem = Array.from({ length: 9 }, (_, i) => ({ x: 0.12 * i / 8, y: 0.02 * i / 8 }));
  const allowance = 0.006;
  const { points } = cutOutline({
    id: "panel",
    grain: { x: 0, y: 1 },
    edges: [
      { id: "hem", points: hem, allowance },
      { id: "sides", points: [hem[8]!, { x: 0.12, y: 0.1 }, { x: 0, y: 0.1 }, hem[0]!], allowance },
    ],
  });
  assert.equal(points.length, 11);
  for (let i = 1; i < 8; ++i) {
    const dx = points[i]!.x - hem[i]!.x;
    const dy = points[i]!.y - hem[i]!.y;
    // The hem tangent is (6, 1), hence the outward normal is (1, -6).
    assert.ok(Math.abs(dx - allowance / Math.sqrt(37)) < 1e-15);
    assert.ok(Math.abs(dy + 6 * allowance / Math.sqrt(37)) < 1e-15);
  }
});

test("trims concave swallowtails when a tight concave curve or notch folds under allowance", () => {
  const allowance: number = 0.006;
  // Tight quarter-circle concave fillet of radius 0.002 < allowance = 0.006 in the top-right
  // corner of an L-shaped panel: naive miters along the 6 short arc segments fold backward
  // and cause non-adjacent offset edges to cross.
  const r: number = 0.002;
  const cx: number = 0.04 + r;
  const cy: number = 0.04 + r;
  const steps: number = 6;
  const arc = Array.from({ length: steps + 1 }, (_, i) => {
    const angle: number = Math.PI + (Math.PI / 2) * (i / steps);
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });
  // CCW L-panel: (0,0) -> (0.08,0) -> (0.08,0.04) -> (0.04+r, 0.04) --concave arc--> (0.04, 0.04+r) -> (0.04, 0.08) -> (0, 0.08)
  const outline = cutOutline({
    id: "concave",
    grain: { x: 0, y: 1 },
    edges: [
      { id: "bottom", points: [{ x: 0, y: 0 }, { x: 0.08, y: 0 }], allowance },
      { id: "rightLow", points: [{ x: 0.08, y: 0 }, { x: 0.08, y: 0.04 }], allowance },
      { id: "step", points: [{ x: 0.08, y: 0.04 }, arc[steps]!], allowance },
      { id: "fillet", points: [...arc].reverse(), allowance },
      { id: "rise", points: [arc[0]!, { x: 0.04, y: 0.08 }], allowance },
      { id: "top", points: [{ x: 0.04, y: 0.08 }, { x: 0, y: 0.08 }], allowance },
      { id: "left", points: [{ x: 0, y: 0.08 }, { x: 0, y: 0 }], allowance },
    ],
  });
  assert.equal(planarRingFailure(outline.points, "concave"), null);
  assert.ok(outline.cutArea > outline.grossArea);
  // The clipped concave corner sits exactly at the intersection of x = 0.04 + allowance
  // and y = 0.04 + allowance, with outer bounds at [-allowance, 0.08 + allowance].
  const xs = outline.points.map(({ x }) => x);
  const ys = outline.points.map(({ y }) => y);
  assert.ok(Math.abs(Math.min(...xs) + allowance) < 1e-12);
  assert.ok(Math.abs(Math.max(...xs) - (0.08 + allowance)) < 1e-12);
  assert.ok(Math.abs(Math.min(...ys) + allowance) < 1e-12);
  assert.ok(Math.abs(Math.max(...ys) - (0.08 + allowance)) < 1e-12);
  assert.ok(
    outline.points.some(
      (p) => Math.abs(p.x - (0.04 + allowance)) < 1e-12 && Math.abs(p.y - (0.04 + allowance)) < 1e-12,
    ),
    JSON.stringify(outline.points),
  );

  // Narrow concave U-slot (width 0.008 < 2 * allowance = 0.012): opposing walls overlap
  // under outward offset and collapse cleanly into a simple outer outline.
  const slotted = cutOutline({
    id: "slot",
    grain: { x: 0, y: 1 },
    edges: [
      {
        id: "loop",
        allowance,
        points: [
          { x: 0, y: 0 },
          { x: 0.1, y: 0 },
          { x: 0.1, y: 0.1 },
          { x: 0.054, y: 0.1 },
          { x: 0.054, y: 0.05 },
          { x: 0.046, y: 0.05 },
          { x: 0.046, y: 0.1 },
          { x: 0, y: 0.1 },
          { x: 0, y: 0 },
        ],
      },
    ],
  });
  assert.equal(planarRingFailure(slotted.points, "slot"), null);
  assert.ok(slotted.cutArea > slotted.grossArea);
  // Outer rectangle of [0, 0.1] x [0, 0.1] expanded by 0.006 on all four sides -> 0.112^2.
  assert.ok(Math.abs(slotted.cutArea - 0.112 * 0.112) < 1e-12, `${slotted.cutArea}`);
});
