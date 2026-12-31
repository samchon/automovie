import assert from "node:assert/strict";
import { test } from "vitest";

import { wrapAngles } from "./wrapAngles";

test("each circular layer gains one thickness and turns a full circle from either end", (): void => {
  for (const thickness of [0, 0.125]) {
    const wrap = { along: 2, across: 2, thickness };
    // Three turns at radii 1 + t/2, 1 + 3t/2 and 1 + 5t/2.
    const length = Math.PI * (6 + 9 * thickness);
    const links = Array.from({ length: 17 }, (_, i) => ({ start: i * length / 17, bends: length / 17 }));
    for (const held of [0, 16]) {
      const turns = wrapAngles(wrap, links, length, held);
      assert.equal(turns[0], 0);
      assert.ok(turns.every((turn) => turn >= 0));
      assert.ok(Math.abs(turns.reduce((sum, turn) => sum + turn, 0) - 1080) < 1e-8);
    }
    const centre = wrapAngles(wrap, links, length, 8);
    for (let i = 1; i <= 8; ++i)
      assert.ok(Math.abs(centre[i]! - centre[17 - i]!) < 1e-8);
  }
});

test("one link needs no contour travel and invalid dimensions still fail", (): void => {
  const link = { start: 0, bends: 0 };
  const wrap = { along: 1, across: 2 };
  assert.deepEqual(wrapAngles(wrap, [link], 0, 0), [0]);
  assert.throws(() => wrapAngles({ ...wrap, across: 0 }, [link], 0, 0), /dimensions/u);
  assert.throws(() => wrapAngles({ ...wrap, thickness: -1 }, [link], 0, 0), /dimensions/u);
  assert.throws(() => wrapAngles(wrap, [link, link], 0, 0), /travel/u);
});

test("eccentric oval wraps preserve full-turn total, symmetry across held centre, and non-contiguous link ranges", (): void => {
  for (const [along, across, thickness] of [
    [4, 1, 0],
    [1, 5, 0.2],
  ] as const) {
    const wrap = { along, across, thickness };
    if (thickness === 0) {
      // Independently integrate the speed of the ellipse over a full turn.
      const steps = 1024;
      let perimeter = 0;
      for (let i = 0; i < steps; ++i) {
        const t = 2 * Math.PI * i / steps;
        perimeter += Math.PI * Math.hypot(along * Math.sin(t), across * Math.cos(t)) / steps;
      }
      const links = Array.from({ length: 15 }, (_, i) => ({ start: i * perimeter / 15, bends: perimeter / 15 }));
      for (const held of [0, 14]) {
        const angles = wrapAngles(wrap, links, perimeter, held);
        assert.ok(Math.abs(angles.reduce((sum, angle) => sum + angle, 0) - 360) < 1e-7);
      }
    }
    const length: number = 14;
    const contiguous = Array.from({ length: 15 }, (_, i: number) => ({
      start: (i * length) / 15,
      bends: length / 15,
    }));
    const fromStart = wrapAngles(wrap, contiguous, length, 0);
    const fromEnd = wrapAngles(wrap, contiguous, length, 14);
    const fromMid = wrapAngles(wrap, contiguous, length, 7);
    assert.ok(fromStart.every((a: number) => Number.isFinite(a) && a >= 0));
    assert.ok(fromEnd.every((a: number) => Number.isFinite(a) && a >= 0));
    const sumStart: number = fromStart.reduce((s: number, a: number) => s + a, 0);
    const sumEnd: number = fromEnd.reduce((s: number, a: number) => s + a, 0);
    assert.ok(Math.abs(sumStart - sumEnd) < 1e-7, `${sumStart} vs ${sumEnd}`);
    for (let i: number = 1; i <= 7; ++i)
      assert.ok(Math.abs(fromMid[i]! - fromMid[15 - i]!) < 1e-7);

    // Non-contiguous link intervals exercise the uncached contourAt(lo) branch.
    const gapped = Array.from({ length: 7 }, (_, i: number) => ({
      start: i * 2,
      bends: 1.5,
    }));
    const gappedTurns = wrapAngles(wrap, gapped, length, 0);
    assert.equal(gappedTurns[0], 0);
    assert.ok(gappedTurns.every((a: number) => Number.isFinite(a) && a >= 0));
  }
});
