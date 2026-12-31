import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import { contourStripOracle } from "../../test/engine/contourStripOracle";
import type { ITurnedFrame } from "../../test/engine/ITurnedFrame";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
import { realizeContourLoft64 } from "./realizeContourLoft64";
import { tessellateContourLoft64 } from "./tessellateContourLoft64";

// A 6 by 3 mm rectangle about the y axis, at y.
const rectangle = (y: number): contourStripOracle.V[] => [
  [-3, y, -1.5],
  [3, y, -1.5],
  [3, y, 1.5],
  [-3, y, 1.5],
];
// The prism over that rectangle, with its planes turned by a frame.
const turnedPrism = (frame: ITurnedFrame): IAutoMovieContourLoft64 => ({
  sections: [0, 3].map((y: number, i: number): IAutoMovieContourLoft64.ISection => ({
    coordinateMm: y,
    loops: [{ curve: contourStripOracle.curve(`prism-${i}`, rectangle(y).map(frame.turn)), winding: 1 }],
  })),
  events: [],
  intervals: [{ beforeMm: 0, afterMm: 3, groups: [{ before: [0], after: [0], supported: true, reason: null }] }],
  chordToleranceMm: 0.25,
});
const prism: IAutoMovieContourLoft64 = turnedPrism(TURNED_FRAMES[0]!);

// Turning, scaling and turning back a point within 4.5 mm round by less than ten units of 2^-53 on each axis.
const TURN_ERROR: number = 1e-17;
const distance = (a: readonly number[], b: readonly number[]): number =>
  Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
const surfaceArea = (p: readonly number[], ids: readonly number[]): number => {
  let area: number = 0;
  for (let t: number = 0; t < ids.length; t += 3)
    area += contourStripOracle.area([[ids[t]!, ids[t + 1]!, ids[t + 2]!].map((i): contourStripOracle.V => [p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!]) as contourStripOracle.Triangle]);
  return area;
};

describe("tessellateContourLoft64", () => {
  test("tessellates a prism's lateral surface in metres with its exact area", () => {
    TURNED_FRAMES.forEach((frame: ITurnedFrame, turned: number): void => {
      const out: IAutoMovieContourLoft64.IResult = tessellateContourLoft64(turnedPrism(frame));
      assert.deepEqual(out.unresolved, [], `frame ${turned}`);
      assert.equal(out.primitiveRanges!.length, 1);
      const p: number[] = Array.from(out.mesh.positions);
      const ids: number[] = Array.from(out.mesh.indices!);
      assert.equal(ids.length % 3, 0);
      assert.ok(ids.every((i: number): boolean => i >= 0 && i < p.length / 3));
      // Perimeter 18 mm times height 3 mm, in square metres.
      const area: number = surfaceArea(p, ids);
      assert.ok(Math.abs(area - 54e-6) < 1e-15, `frame ${turned}: ${area}`);
      // The eight corners are the only vertices, each held once.
      const corners: number[][] = [0, 3].flatMap(rectangle).map((corner) => corner.map((x) => x * 0.001));
      assert.equal(p.length, 24, `frame ${turned}`);
      const held: Set<number> = new Set();
      for (let i: number = 0; i < p.length; i += 3) {
        const at: number[] = frame.back([p[i]!, p[i + 1]!, p[i + 2]!]);
        held.add(corners.findIndex((corner) => distance(corner, at) <= TURN_ERROR));
      }
      assert.ok(held.size === 8 && !held.has(-1), `frame ${turned}: ${[...held]}`);
      assert.equal(out.mesh.normals!.length, p.length);
      assert.equal(out.mesh.uvs, null);
      assert.equal(out.mesh.skin, null);
    });
  });

  test("splits one boundary into two in planes of any direction", () => {
    // Every ring and the pair of corners that the slit joins are unlike the others, so no choice is a tie.
    const lower: contourStripOracle.V[] = [[-3, 0, -1.5], [3, 0, -1.5], [3.5, 0, 1.5], [-3, 0, 1.5]];
    const diamond = (x: number, r: number): contourStripOracle.V[] => [[x + r, 3, 0], [x, 3, r], [x - r, 3, 0], [x, 3, -r]];
    const upper: contourStripOracle.V[][] = [diamond(-2, 0.75), diamond(2, 1)];
    const rings: contourStripOracle.V[][] = [lower, ...upper];
    const corners: number[][] = rings.flat().map((corner) => corner.map((x) => x * 0.001));
    const key = (a: number, b: number): string => (a < b ? `${a}:${b}` : `${b}:${a}`);
    const expected: string[] = rings.flatMap((_, r) => [0, 1, 2, 3].map((k) => key(4 * r + k, 4 * r + ((k + 1) % 4))));
    const areas: number[] = TURNED_FRAMES.map((frame: ITurnedFrame, turned: number): number => {
      const out: IAutoMovieContourLoft64.IResult = tessellateContourLoft64({
        sections: [[lower], upper].map((loops, i): IAutoMovieContourLoft64.ISection => ({
          coordinateMm: 3 * i,
          loops: loops.map((loop, j) => ({ curve: contourStripOracle.curve(`split-${i}-${j}`, loop.map(frame.turn)), winding: 1 })),
        })),
        events: [{
          name: "split", kind: "saddle", regular: true, coordinateMm: 1.5, beforeMm: 0, afterMm: 3,
          before: [0], after: [0, 1], terminal: null,
        }],
        intervals: [{ beforeMm: 0, afterMm: 3, groups: [{ before: [0], after: [0, 1], supported: true, reason: null }] }],
        chordToleranceMm: 0.25,
      });
      assert.deepEqual(out.unresolved, [], `frame ${turned}`);
      const p: number[] = Array.from(out.mesh.positions);
      const ids: number[] = Array.from(out.mesh.indices!);
      const corner: number[] = Array.from({ length: p.length / 3 }, (_, i): number => {
        const at: number[] = frame.back([p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!]);
        return corners.findIndex((authored) => distance(authored, at) <= TURN_ERROR);
      });
      assert.deepEqual([...corner].sort((a, b) => a - b), corners.map((_, i) => i), `frame ${turned}`);
      const uses: Map<string, number> = new Map();
      ids.forEach((id, i): void => {
        const edge: string = key(corner[id]!, corner[ids[i % 3 === 2 ? i - 2 : i + 1]!]!);
        uses.set(edge, (uses.get(edge) ?? 0) + 1);
      });
      // The three rings bound the sheet and every other edge joins two faces.
      assert.deepEqual([...uses].filter(([, count]) => count === 1).map(([edge]) => edge).sort(), [...expected].sort());
      assert.ok([...uses.values()].every((count) => count === 1 || count === 2), `frame ${turned}`);
      // One sheet with three boundaries and no handle: V - E + F = 2 - 3.
      assert.equal(corner.length - uses.size + ids.length / 3, -1, `frame ${turned}`);
      return surfaceArea(p, ids);
    });
    // The least area is a sum of 14 triangles, each within a few units of 2^-53 of its own size.
    for (const [turned, area] of areas.entries())
      assert.ok(Math.abs(area / areas[0]! - 1) < 1e-13, `frame ${turned}: ${area}`);
  });

  test("publishes each section ring closed, in metres, with one phase per point", () => {
    for (const frame of TURNED_FRAMES) {
      const out: IAutoMovieContourLoft64.IResult = tessellateContourLoft64(turnedPrism(frame));
      assert.equal(out.construction.length, 2);
      out.construction.forEach((ring, i: number): void => {
        assert.equal(ring.closed, true);
        assert.equal(ring.points.length, ring.phases?.length);
        const points: number[][] = ring.points.map((q) => frame.back(q));
        assert.ok(points.every((q) => Math.abs(q[1]! - 0.003 * i) <= TURN_ERROR));
        for (const corner of rectangle(3 * i))
          assert.ok(points.some((q) => distance(q, corner.map((x) => x * 0.001)) <= TURN_ERROR));
      });
    }
  });

  test("retains the original ordinal of an unresolved group in unsorted intervals", () => {
    const result = realizeContourLoft64({
      ...prism,
      sections: [...prism.sections, {
        coordinateMm: 6,
        loops: [{ curve: contourStripOracle.curve("prism-2", rectangle(6)), winding: 1 }],
      }],
      intervals: [
        { beforeMm: 3, afterMm: 6, groups: [{ before: [0], after: [0], supported: true, reason: null }] },
        { beforeMm: 0, afterMm: 3, groups: [{ before: [0], after: [0], supported: false, reason: "Saved gap" }] },
      ],
    });
    assert.ok(!result.success);
    assert.ok(result.value !== null && result.value.mesh.indices!.length > 0);
    assert.equal(result.errors[0]!.path, "$input.intervals[1].groups[0]");
    assert.deepEqual(result.value.unresolved, [{
      interval: 1,
      group: 0,
      beforeMm: 0,
      afterMm: 3,
      incoming: 1,
      outgoing: 1,
      reason: "Saved gap",
    }]);
  });

  test("reports explicit brackets against their original intervals and events", () => {
    const interval: IAutoMovieContourLoft64.IInterval = {
      beforeMm: 0, afterMm: 6, groups: [],
    };
    const event: IAutoMovieContourLoft64.IEvent = {
      name: "unbracketed cap",
      kind: "maximum",
      regular: true,
      coordinateMm: 4,
      beforeMm: 0,
      afterMm: 6,
      before: [0],
      after: [],
      terminal: [0, 4, 0],
    };
    const result = realizeContourLoft64({
      ...prism,
      sections: [...prism.sections, { coordinateMm: 6, loops: [] }],
      intervals: [interval],
      events: [event],
    });

    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map(({ path, value }) => [path, value]), [
      ["$input.intervals[0]", interval],
      ["$input.events[0]", event],
    ]);
  });

  test("retains a valid slab alongside an unaddressable declared interval", () => {
    const invalid: IAutoMovieContourLoft64.IInterval = { beforeMm: 0, afterMm: 6, groups: [] };
    const result = realizeContourLoft64({
      ...prism,
      intervals: [invalid, ...prism.intervals],
    });

    assert.ok(!result.success && result.value !== null);
    assert.equal(result.errors[0]?.path, "$input.intervals[0]");
    assert.equal(result.errors[0]?.value, invalid);
    assert.equal(result.value.primitiveRanges?.length, 1);
    assert.ok(result.value.mesh.indices!.length > 0);
  });
});
