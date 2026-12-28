import { nclose } from "@automovie/config";
import type { IAutoMovieMotionInterval } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { contactPieces } from "../test/clip-fitting/contactPieces";
import type { IClipLink } from "./IClipLink";
import type { IContactPiece } from "./IContactPiece";
import { addClipSeconds } from "./addClipSeconds";
import { findContactSpans } from "./findContactSpans";
import { listTouchLinks } from "./listTouchLinks";
import { prepareTouchMotion } from "./prepareTouchMotion";

interface IEdge {
  readonly spans: readonly IAutoMovieMotionInterval[];
  readonly boxes: number;
  readonly unresolved: readonly [number, number][];
}

function edge(rising: boolean, time: number, recorded: boolean, jumps: boolean): IEdge {
  const slope: number = rising ? 1 : -1;
  const values: number[] = [0, 1].flatMap((at) => {
    const position: number[] = [0, rising ? at : 1 - at, 0];
    return recorded && !jumps ? [0, slope, 0, ...position, 0, slope, 0] : position;
  });
  const unresolved: [number, number][] = [];
  let reads: number = 0;
  let boxes: number = 0;
  const source = new Proxy(values, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const probes: Set<string> = new Set();
  const pieces: IContactPiece[] = [...contactPieces([0, 1], source,
    jumps ? "step" : recorded ? "cubicspline" : "linear")].map((piece) => ({
    ...piece,
    read: (a, b) => {
      const query: string = `${a}/${b}`;
      assert.ok(!probes.has(query));
      probes.add(query);
      if (a !== b) ++boxes;
      assert.ok(probes.size <= 260, `the edge stopped advancing at ${a}`);
      return piece.read(a, b);
    },
  }));
  assert.ok(reads > 0 && reads <= values.length);
  reads = 0;
  const spans: readonly IAutoMovieMotionInterval[] = findContactSpans(
    { type: "found", distance: 0.5, speed: 3, gap: 0, least: 0 },
    pieces, time,
    (before: number, after: number): number => unresolved.push([before, after]),
  ).map(({ start, end }) => ({ start, end }));
  assert.equal(reads, 0);
  return { spans, boxes, unresolved };
}

describe("Contact edges in a recorded clip", (): void => {
  test("inserting two edges before adjacent cuts keeps jumps on the immediate predecessors", () => {
    const read = (time: number, jumps: boolean) => ({
      time, jumps, places: new Float64Array(), turns: new Float64Array(),
      mirrors: new Float64Array(), numbers: new Float64Array(),
    });
    const frames = [read(0, true), read(1, true), read(2, false)];
    const result = addClipSeconds(read, frames, [1.8, 0.1, 0.9, 1, 0.1, 1.2]);
    assert.deepEqual(result.map(({ time, jumps }) => [time, jumps]), [
      [0, false], [0.1, false], [0.9, true], [1, false], [1.2, false], [1.8, true], [2, false],
    ]);
    assert.deepEqual(frames.map(({ jumps }) => jumps), [true, true, false]);
  });

  test("a relative probe retains the native speed certificate across a sign key", () => {
    const position = { x: 0, y: 0, z: 0 };
    const rotation = { ...position, w: 1 };
    const at = { position, rotation };
    const source: IClipLink = {
      id: "0", parent: -1, used: true, compare: rotation, scale: null,
      rest: { translation: position, rotation, scale: { x: 1, y: 1, z: 1 } },
      translation: { channel: { kind: "node", node: "0", path: "translation" }, times: [0, 2],
        values: [0, 0, 0, 1, 0, 0], interpolation: "linear" },
      rotation: { channel: { kind: "node", node: "0", path: "rotation" }, times: [0, 1, 2],
        values: [0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0, -1], interpolation: "step" },
    };
    const touch = { point: { link: 0, at }, support: { link: -1, at } };
    const pieces = [...prepareTouchMotion(listTouchLinks([source], touch), touch, 2)];
    const boxes = [0, 0];
    const spans = findContactSpans({ type: "found", speed: 0.5, distance: 0, gap: 0, least: 1.5 },
      pieces.map((piece, i) => ({
        ...piece, read: (a, b) => {
          if (a !== b) ++boxes[i]!;
          return piece.read(a, b);
        },
      })), 1 / 1024, () => assert.fail("a constant speed tie"));
    assert.equal(pieces.length, 2);
    assert.ok(boxes.every((n) => n <= 1), JSON.stringify(boxes));
    assert.deepEqual(spans.map(({ start, end }) => [start, end]), [[0, 2]]);
  });

  test("clustered roots include a speed release before a monotone height crossing", () => {
    const h = 1 / 1024;
    const rows = [0, 1].flatMap((u) => {
      const vx = 247 / 64 + 1.5 * u - 3 * u * u;
      const x = h * u * (247 / 64 + 0.75 * u - u * u);
      return [vx, 3, 0, x, 3 * h * u, 0, vx, 3, 0];
    });
    const pieces = [...contactPieces([0, h], rows, "cubicspline")];
    for (const gap of [0, h / 4]) {
      const spans = findContactSpans({ type: "found", speed: 5, distance: 1.5 * h, gap, least: gap * 2 },
        pieces, h, () => assert.fail("ordered speed and distance roots"));
      assert.deepEqual(spans.map(({ start, end }) => [start / h, end / h]),
        gap ? [[0, 0.5]] : [[0, 0.125], [0.375, 0.5]]);
    }
  });

  test("topology admits an exact least between nonrepresentable affine crossings", () => {
    const spans = findContactSpans({ type: "found", speed: 3, distance: 0.75, gap: 0, least: 0.5 },
      contactPieces([0, 1], [0, -1.25, 0, 0, 1.75, 0], "linear"), 1 / 1024, () => assert.fail("equal width"));
    assert.equal(spans.length, 1);
  });

  test("three clustered roots at a clock edge retain both contacts", () => {
    const time = 1 / 1024;
    const values = [0, 1024].flatMap((u) => {
      const a = u - 0.5;
      const b = u - 0.625;
      const c = u - 0.875;
      // Position and velocity use dyadic scales of 2^-26 and 2^-16.
      const y = 1 + a * b * c / 67108864;
      const v = (a * b + b * c + a * c) / 65536;
      return [0, v, 0, 0, y, 0, 0, v, 0];
    });
    const pieces = [...contactPieces([0, 1], values, "cubicspline")];
    for (const [gap, least, count] of [[0, 0, 2], [time / 8, time * 0.75, 1], [0, time * 0.75, 0]] as const) {
      const spans = findContactSpans({ type: "found", speed: 100, distance: 1, gap, least },
        pieces, time, () => assert.fail("the three dyadic roots are distinct"));
      assert.equal(spans.length, count, JSON.stringify(spans));
      if (count === 2) {
        assert.ok(spans[0]!.end < spans[1]!.start);
        assert.deepEqual(spans.map(({ begin, finish }) => [begin[0], finish[1]]),
          [[0, time / 2], [time * 0.625, time * 0.875]]);
      }
    }
  });

  test("topology separates two gap allowances straddling an irrational cubic crossing", () => {
    const pieces = [...contactPieces([0, 1], [0, 1, 0, 0, 0, 0, 0, 1, 0,
      0, -1, 0, 0, 0, 0, 0, -1, 0], "cubicspline")];
    // y = t(1-t), so the gap above 1/5 lasts sqrt(1/5) seconds.
    for (const gap of [0.44721, 0.44722]) {
      const spans = findContactSpans(
        { type: "found", speed: 2, distance: 0.2, least: 0.9, gap },
        pieces, 1 / 1024, () => assert.fail("the monotone sides resolve the gap"),
      );
      assert.equal(spans.length, gap < Math.sqrt(0.2) ? 0 : 1);
    }
  });

  test("topology uses proved cubic threshold times for least and gap", () => {
    const pieces = [...contactPieces([0, 1], [0, -1, 0, 0, 0.25, 0, 0, -1, 0,
      0, 1, 0, 0, 0.25, 0, 0, 1, 0], "cubicspline")];
    for (const least of [0.25, 0.2501]) {
      const spans = findContactSpans(
        { type: "found", speed: 0.25, distance: 1 / 64, least, gap: 0 },
        pieces, 1 / 1024, () => assert.fail("exact dyadic crossing"),
      );
      assert.equal(spans.length, least === 0.25 ? 1 : 0);
    }
  });
  test("exclusion needs one interval per source piece and subdivision stays local after an edit", (): void => {
    for (const count of [16, 32]) {
      const times = Array.from({ length: count + 1 }, (_, i) => i);
      for (const edited of [false, true]) {
        const values = times.flatMap((second) => [
          0, 0, 0, 0, 1, 0, 0, edited && second === 3 ? -8 : 0, 0,
        ]);
        const visits: number[] = new Array<number>(count).fill(0);
        const pieces = [...contactPieces(times, values, "cubicspline")].map((piece): IContactPiece => ({
          ...piece,
          read: (a, b) => {
            visits[piece.start]!++;
            return piece.read(a, b);
          },
        }));
        const spans = findContactSpans(
          { type: "found", speed: 10, distance: 0.5, least: 0, gap: 0 },
          pieces, 1 / 1024, () => assert.fail("unexpected open interval"),
        );
        assert.equal(spans.length, edited ? 1 : 0);
        for (const [i, n] of visits.entries()) {
          if (edited && i === 3) {
            // Two height crossings, at most two adjacent boxes per edge at each depth.
            assert.ok(n > 1 && n <= 1 + 4 * 2 * 10 + 1, String(n));
            assert.ok(spans[0]!.start > 3 && spans[0]!.end < 4);
          } else assert.equal(n, 1);
        }
      }
    }
  });

  test("a singular interval separates certified holds even when the gap allowance covers it", (): void => {
    const [source] = contactPieces([0, 1], [0, 0, 0, 0, 0, 0], "linear");
    const unresolved: [number, number][] = [];
    let reads: number = 0;
    const spans = findContactSpans(
      { type: "found", speed: 1, distance: 0, least: 0, gap: 1 },
      [{
        ...source!,
        fixed: false,
        read: (a, b) => {
          assert.ok(++reads <= 1 + 2 * 20 * 10 + 1);
          return a < 0.5 && b > 0.25 ? null : source!.read(a, b);
        },
      }], 1 / 1024, (a, b) => unresolved.push([a, b]),
    );
    assert.deepEqual(unresolved, [[0.25, 0.5]]);
    assert.deepEqual(spans.map(({ start, end }) => [start, end]), [[0, 0.25], [0.5, 1]]);
  });

  test("an isolated touch at a redundant key has no duration at zero distance", (): void => {
    for (const times of [[0, 1], [0, 0.5, 1]]) {
      const values = times.flatMap((t) => [
        0, 2 * t - 1, 0, 0, (t - 0.5) * (t - 0.5), 0, 0, 2 * t - 1, 0,
      ]);
      const spans = findContactSpans(
        { type: "found", speed: 1, distance: 0, least: 0, gap: 0 },
        contactPieces(times, values, "cubicspline"), 1 / 1024,
        () => assert.fail("a nonzero polynomial cannot rest on the plane"),
      );
      assert.deepEqual(spans, []);
    }
  });

  for (const rising of [true, false]) {
    const direction: string = rising ? "leaves" : "arrives";
    test(`the point ${direction} at the same time on the cubic and linear recording`, (): void => {
      const time: number = 1 / 1024;
      // The unoptimized recording and sampled paths produced these binary intervals.
      const baseline: readonly IAutoMovieMotionInterval[] = rising
        ? [{ start: 0, end: 0.5 + time / 2 }]
        : [{ start: 0.5 - time / 2, end: 1 }];
      for (const recorded of [true, false]) {
        const { spans, boxes, unresolved }: IEdge = edge(rising, time, recorded, false);
        assert.deepEqual(unresolved, []);
        assert.deepEqual(spans, baseline);
        assert.ok(nclose(rising ? spans[0]!.end : spans[0]!.start, 0.5, time));
        // One initial box and two children per level to the clock tolerance.
        assert.ok(boxes <= 1 + 2 * 10, `${boxes} edge boxes`);
        const jump: IEdge = edge(rising, time, recorded, true);
        assert.deepEqual(jump.unresolved, []);
        // A STEP holds the left key for the whole interval, then jumps at one.
        assert.deepEqual(jump.spans, rising ? [{ start: 0, end: 1 }] : []);
        assert.equal(jump.boxes, 1);
      }
    });

    test(`the point ${direction} even when no representable second splits the bracket`, (): void => {
      const { spans, boxes, unresolved }: IEdge = edge(rising, Number.EPSILON / 16, true, false);
      assert.ok(boxes <= 1 + 2 * 56);
      assert.equal(spans.length, 1);
      const { start, end }: IAutoMovieMotionInterval = spans[0]!;
      assert.equal(rising ? start : end, rising ? 0 : 1);
      assert.ok(Math.abs((rising ? end : start) - 0.5) <= Number.EPSILON);
      assert.equal(unresolved.length, 1);
      const [before, after]: [number, number] = unresolved[0]!;
      assert.ok(before < after && (before + after) / 2 === (rising ? end : start));
    });
  }
});
