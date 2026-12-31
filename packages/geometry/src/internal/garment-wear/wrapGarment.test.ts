import type { IAutoMovieGarmentCut, IAutoMovieGarmentRing, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { IGarmentRing } from "./IGarmentRing";
import { claimGarmentRings } from "./claimGarmentRings";
import { placeGarment } from "./placeGarment";
import { prepareGarmentRing } from "./prepareGarmentRing";
import { wrapGarment } from "./wrapGarment";

type Point = [x: number, y: number, z: number];
type Placement = IAutoMovieGarmentCut.IPlacement;

const SIDES: number = 48;
const BACK = { y: 180, z: 0 };

/** A round post from one point to another, closed at both ends, with the ring that states it. */
function post(from: Point, to: Point, radius: number, front: Point): { positions: number[]; indices: number[]; ring: IAutoMovieGarmentRing } {
  const way = to.map((value, k) => value - from[k]!);
  const length: number = hypotBinary64(way[0]!, way[1]!, way[2]!);
  const cross = (a: readonly number[], b: readonly number[]): number[] =>
    [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
  const side: number[] = cross(way.map((value) => value / length), front);
  const spot = (share: number, turn: number): Point => [0, 1, 2].map((k) => from[k]! + share * way[k]! +
    radius * (cosBinary64(turn) * side[k]! + sinBinary64(turn) * front[k]!)) as Point;
  const positions: number[] = [];
  const indices: number[] = [];
  const rows: number = 24;
  for (let row: number = 0; row <= rows; ++row)
    for (let i: number = 0; i < SIDES; ++i) {
      positions.push(...spot(row / rows, 2 * Math.PI * i / SIDES));
      if (row === rows) continue;
      const [a, b] = [row * SIDES + i, row * SIDES + (i + 1) % SIDES];
      indices.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  const name = ([x, y, z]: Point): IAutoMovieVector3 => ({ x, y, z });
  return {
    positions, indices,
    ring: {
      points: Array.from({ length: SIDES }, (_, i) => name(spot(0.5, 2 * Math.PI * i / SIDES))),
      line: [name(from), name(to)],
      front: name(front),
    },
  };
}

/** Flat pieces, each a net of rows, and what holds them together. */
function wrap(
  pieces: Readonly<Record<string, { xs: readonly number[]; ys: readonly number[]; held?: number; placement: Partial<Placement> & Pick<Placement, "translation"> }>>,
  wearer: { positions: number[]; indices: number[]; rings: Record<string, IAutoMovieGarmentRing> },
  seams: readonly (readonly [string, number, string, number, (readonly number[])?])[],
  scale: number = 1,
  clearance = { gap: 0.002 * scale, apart: 0.001 * scale },
  across: readonly (readonly [string, string, number, readonly number[]])[] = [],
): { at: (id: string, row: number, column: number) => Point; flat: (id: string, row: number, column: number) => { x: number; y: number } } {
  const flat: { x: number; y: number }[] = [];
  const panels: string[] = [];
  const indices: number[] = [];
  const starts: Record<string, number> = {};
  for (const [id, { xs, ys }] of Object.entries(pieces)) {
    const start: number = starts[id] = flat.length;
    for (const [r, y] of ys.entries()) for (const [c, x] of xs.entries()) {
      flat.push({ x, y });
      panels.push(id);
      if (!r || !c) continue;
      const [a, b, d, e] = [start + (r - 1) * xs.length + c - 1, start + (r - 1) * xs.length + c, start + r * xs.length + c - 1, start + r * xs.length + c];
      indices.push(a, b, e, a, e, d);
    }
  }
  const drawOf = (id: string, row: number, column: number): number => {
    const { xs } = pieces[id]!;
    return starts[id]! + row * xs.length + (column < 0 ? xs.length + column : column);
  };
  const placements: Record<string, Placement> = Object.fromEntries(Object.entries(pieces).map(([id, { placement }]) =>
    [id, { pivot: { x: 0, y: 0 }, turn: { y: 0, z: 0 }, ...placement }]));
  const rings: ReadonlyMap<string, IGarmentRing> =
    new Map(Object.entries(wearer.rings).map(([name, ring]) => [name, prepareGarmentRing(ring)!]));
  const places: Float64Array = placeGarment({ flat, panels }, placements, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, rings);
  let reads: number = 0;
  const first = indices[0]!;
  if (indices.length) Object.defineProperty(indices, 0, { get() { ++reads; return first; } });
  wrapGarment({
    topology: {
      flat, panels, indices,
      seams: [
        ...seams.map(([a, from, b, to, rows = [...pieces[a]!.ys.keys()]]) => ({
          id: `${a}-${b}`, notches: rows.map(() => null),
          a: rows.map((row) => drawOf(a, row, from)), b: rows.map((row) => drawOf(b, row, to)),
        })),
        ...across.map(([a, b, row, columns]) => ({
          id: `${a}-${b}-across`, notches: columns.map(() => null),
          a: columns.map((col) => drawOf(a, row, col)),
          b: columns.map((col) => drawOf(b, row, pieces[b]!.xs.length - 1 - col)),
        })),
      ],
    },
    placements,
    rings,
    surfaces: [wearer], places, shut: [], ...clearance,
    held: new Set(Object.entries(pieces).flatMap(([id, { xs, held }]) => held === undefined ? [] : [...xs.keys()].map((column) => drawOf(id, held, column)))),
  });
  assert.equal(reads, indices.length && Object.values(placements).some(({ around }) => around !== undefined) ? 1 : 0);
  return {
    at: (id, row, column) => {
      const draw: number = 3 * drawOf(id, row, column);
      return [places[draw]!, places[draw + 1]!, places[draw + 2]!];
    },
    flat: (id, row, column) => flat[drawOf(id, row, column)]!,
  };
}

const steps = (from: number, to: number, count: number): number[] =>
  Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count);
const apart = (a: Point, b: Point): number => hypotBinary64(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How far a chord of the outline may lie from a round one, for the lanes that the outline has. */
const CHORD: number = 0.004;

describe("wrapGarment", () => {
  /** A front and a back round an upright post, a tenth of the size where asked. */
  function top(scale: number, half: number) {
    const body = post([0, -scale, 0], [0, scale, 0], 0.15 * scale, [0, 0, 1]);
    const xs: number[] = steps(-half * scale, half * scale, 16);
    const ys: number[] = steps(-0.4 * scale, 0.2 * scale, 12);
    const cloth = wrap({
      front: { xs, ys, placement: { translation: { x: 0, y: 0, z: 0.4 * scale }, around: "stem" } },
      back: { xs, ys, placement: { translation: { x: 0, y: 0, z: -0.4 * scale }, turn: BACK, around: "stem" } },
      patch: {
        xs: [-0.05 * scale, 0, 0.05 * scale], ys: [-0.1 * scale, -0.05 * scale, 0],
        placement: { translation: { x: 0, y: 0, z: 0.5 * scale }, around: "stem", layer: 1 },
      },
    }, { ...body, rings: { stem: body.ring } }, [["front", -1, "back", 0], ["front", 0, "back", -1]], scale);
    return { ...cloth, rows: ys.length, columns: xs.length };
  }

  it("closes a front and a back round a post, as wide as their cloth, and lays a patch on the front", () => {
    const { at, rows, columns, flat } = top(1, 0.26);
    const radius: number = 4 * 0.26 / (2 * Math.PI);
    for (let row: number = 0; row < rows; ++row) {
      assert.ok(apart(at("front", row, -1), at("back", row, 0)) < CHORD);
      assert.ok(apart(at("front", row, 0), at("back", row, -1)) < CHORD);
      for (let column: number = 0; column < columns; ++column) {
        const [x, y, z] = at("front", row, column);
        assert.ok(Math.abs(y - flat("front", row, column).y) < 1e-9);
        assert.ok(Math.abs(hypotBinary64(x, z) - radius) < CHORD, `${hypotBinary64(x, z)}`);
        assert.ok(z > -CHORD);
      }
    }
    for (let row: number = 0; row < 3; ++row) for (let column: number = 0; column < 3; ++column) {
      const [x, , z] = at("patch", row, column);
      assert.ok(z > 0 && hypotBinary64(x, z) > radius + 0.001 - CHORD);
    }
    assert.ok(hypotBinary64(at("patch", 1, 1)[0], at("patch", 1, 1)[2]) > hypotBinary64(at("front", 6, 8)[0], at("front", 6, 8)[2]));
  });

  it("lays pieces that are stated within a part along it, whichever way the part points", () => {
    const from: Point = [0.3, 1, 0.2];
    const half: number = 0.085;
    const radius: number = 4 * half / (2 * Math.PI);
    for (const [way, front] of [
      [[0.6, 0, -0.8], [0, 1, 0]], [[0, -1, 0], [1, 0, 0]], [[-1, 0, 0], [0, 0, -1]],
    ] as readonly (readonly [Point, Point])[]) {
      const limb = post(from, from.map((value, k) => value + way[k]!) as Point, 0.05, front);
      const [xs, ys] = [steps(-half, half, 16), steps(0.3, 0.7, 8)];
      const { at } = wrap({
        front: { xs, ys, placement: { translation: { x: 0, y: 0, z: 0.1 }, around: "limb", within: true } },
        back: { xs, ys, placement: { translation: { x: 0, y: 0, z: -0.1 }, turn: BACK, around: "limb", within: true } },
      }, { ...limb, rings: { limb: limb.ring } }, [["front", -1, "back", 0], ["front", 0, "back", -1]]);
      for (const [row, level] of ys.entries()) {
        const seam: number = apart(at("front", row, -1), at("back", row, 0));
        assert.ok(seam < CHORD, `${seam} at ${level}`);
        for (const column of xs.keys()) {
          const off: number[] = at("front", row, column).map((value, k) => value - from[k]!);
          const dot = (axis: Point): number => off[0]! * axis[0] + off[1]! * axis[1] + off[2]! * axis[2];
          assert.ok(Math.abs(dot(way) - level) < 1e-9, `level ${dot(way)} of ${level}`);
          assert.ok(dot(front) > -CHORD);
          const out: number = Math.sqrt(off.reduce((sum, value) => sum + value * value, 0) - dot(way) * dot(way));
          assert.ok(Math.abs(out - radius) < CHORD, `${out} from the axis`);
        }
      }
    }
  });

  it("closes equal panels on a noncircular post with surplus cloth on both sides", () => {
    const gaps: number[] = [];
    // The physical gap is the requested clearance plus one cloth thickness.
    const gap: number = 0.003 + 0.001;
    for (const [width, depth] of [[0.17, 0.095], [0.18, 0.09]] as const) {
      const outline = [
        [0.1, depth], [width, 0.035], [width, -0.035], [0.1, -depth],
        [-0.1, -depth], [-width, -0.035], [-width, 0.035], [-0.1, depth],
      ] as const;
      const ring: IAutoMovieGarmentRing = {
        points: outline.map(([x, z]) => ({ x, y: 0.38, z })),
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 1 },
      };
      const indices: number[] = [];
      const n: number = outline.length;
      for (let i: number = 0; i < n; ++i) {
        const j: number = (i + 1) % n;
        indices.push(i, j, j + n, i, j + n, i + n);
      }
      const wearer = {
        positions: [0, 0.76].flatMap((y) => outline.flatMap(([x, z]) => [x, y, z])),
        indices, rings: { post: ring },
      };
      for (const half of [0.25, 0.275]) {
        const xs = steps(-half, half, 16);
        const ys = steps(0.1, 0.6, 10);
        const { at } = wrap({
          front: { xs, ys, placement: { translation: { x: 0, y: 0, z: 0.3 }, around: "post" } },
          back: { xs, ys, placement: { translation: { x: 0, y: 0, z: -0.25 }, turn: BACK, around: "post" } },
        }, wearer, [["front", -1, "back", 0], ["front", 0, "back", -1]], 1, { gap, apart: 0.002 });
        let widest: number = 0;
        for (let row: number = 0; row < ys.length; ++row) {
          for (const [a, b] of [[0, -1], [-1, 0]] as const) {
            const p = at("front", row, a);
            const q = at("back", row, b);
            widest = Math.max(widest, hypotBinary64(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
          }
        }
        gaps.push(widest);
      }
    }
    assert.ok(gaps.every((width) => width <= gap), JSON.stringify(gaps));
  });

  it("gives a tenth of the size the same shape", () => {
    const [whole, tenth] = [top(1, 0.26), top(0.1, 0.26)];
    for (let row: number = 0; row < whole.rows; ++row) for (let column: number = 0; column < whole.columns; ++column)
      assert.ok(apart(whole.at("front", row, column), tenth.at("front", row, column).map((value) => 10 * value) as Point) < 1e-9);
  });

  it("keeps a wrapped panel outside the widest section when an unrelated flat piece is added", () => {
    for (const scale of [1, 0.1]) {
      const body = post([0, -scale, 0], [0, scale, 0], 0.15 * scale, [0, 0, 1]);
      // The post widens to 200 mm at the middle and narrows again.
      for (let i = 0; i < body.positions.length; i += 3) {
        const taper = Math.max(0, 1 - Math.abs(body.positions[i + 1]!) / (0.25 * scale));
        body.positions[i] = body.positions[i]! * (1 + taper / 3);
        body.positions[i + 2] = body.positions[i + 2]! * (1 + taper / 3);
      }
      const axis = { ...body.ring, points: body.ring.points.map(({ x, y, z }) =>
        ({ x: 4 * x / 3, y, z: 4 * z / 3 })) };
      const wearer = { ...body, rings: { axis } };
      const strip = {
        xs: steps(-0.06 * scale, 0.06 * scale, 4), ys: steps(-0.4 * scale, 0.4 * scale, 16),
        placement: { translation: { x: 0, y: 0, z: scale }, around: "axis" },
      };
      const flat = {
        xs: [-1.5 * scale, 1.5 * scale], ys: [-1.5 * scale, 1.5 * scale],
        placement: { translation: { x: 0, y: 0, z: 2 * scale } },
      };
      const alone = wrap({ strip }, wearer, [], scale);
      const together = wrap({ strip, flat }, wearer, [], scale);
      const before = alone.at("strip", 8, 2)[2];
      const after = together.at("strip", 8, 2)[2];
      assert.ok(before >= 0.2 * scale && after >= 0.2 * scale, JSON.stringify({ before, after, scale }));
      for (const row of strip.ys.keys()) for (const column of strip.xs.keys())
        assert.ok(apart(together.at("strip", row, column), alone.at("strip", row, column)) < CHORD * scale);
    }
  });

  it("counts a sewn horizontal rim once when laying a band below a tube", (): void => {
    for (const scale of [1, 0.1]) {
      const body = post([0, -scale, 0], [0, scale, 0], 0.15 * scale, [0, 0, 1]);
      const wearer = { ...body, rings: { axis: body.ring } };
      const xs = steps(-0.52 * scale, 0.52 * scale, 18);
      const ys = steps(-0.52 * scale, 0.52 * scale, 18);
      const placement = { translation: { x: 0, y: 0, z: scale }, around: "axis" };
      const whole = wrap({ tube: { xs, ys, placement } }, wearer, [["tube", 0, "tube", -1]], scale);
      // Turn the upper chart half a turn so both charts end at the join.
      const joined = wrap({
        tube: { xs: [...xs].reverse(), ys: ys.slice(9).reverse(), placement },
        band: { xs, ys: ys.slice(0, 10), placement },
      }, wearer, [["tube", 0, "tube", -1], ["band", 0, "band", -1]], scale,
      undefined, [["tube", "band", 9, [...xs.keys()]]]);
      for (const column of xs.keys()) {
        const expected = whole.at("tube", 9, column);
        const a = joined.at("tube", 9, xs.length - 1 - column);
        const b = joined.at("band", 9, column);
        assert.ok(apart(a, expected) < CHORD * scale, JSON.stringify({ expected, a, b }));
        assert.ok(apart(b, expected) < CHORD * scale);
        assert.ok(apart(a, b) < 0.001 * scale);
      }
    }
  });

  it("a seam across the unsupported end does not open the sides round a post", (): void => {
    const opened: number[][] = [];
    for (const scale of [1, 0.1]) {
      const stem = post([0, -0.5 * scale, 0], [0, 0.5 * scale, 0], 0.15 * scale, [0, 0, 1]);
      const wearer = { ...stem, rings: { column: stem.ring } };
      const xs = steps(-0.26 * scale, 0.26 * scale, 8);
      const ys = steps(-0.4 * scale, 0.9 * scale, 13);
      const pieces = {
        a: { xs, ys, placement: { translation: { x: 0, y: 0, z: 0.4 * scale }, around: "column" } },
        b: { xs, ys, placement: { translation: { x: 0, y: 0, z: -0.4 * scale }, turn: BACK, around: "column" } },
      };
      // Both sides close around the post. The last 40 cm extend beyond it,
      // where the two ends have room to meet across either half of the top.
      for (const columns of [[], [1, 2, 3], [5, 6, 7]]) {
        const { at } = wrap(pieces, wearer, [["a", -1, "b", 0], ["a", 0, "b", -1]], scale,
          undefined, columns.length ? [["a", "b", ys.length - 1, columns]] : []);
        const gap: number = Math.max(
          apart(at("a", 4, -1), at("b", 4, 0)),
          apart(at("a", 4, 0), at("b", 4, -1)),
        ) / scale;
        const end: number = columns.reduce((most, i) =>
          Math.max(most, apart(at("a", ys.length - 1, i), at("b", ys.length - 1, 8 - i)) / scale), 0);
        const closed: boolean = gap <= 0.002;
        if (!closed) opened.push([scale, columns[0] ?? 0, gap, end]);
      }
    }
    assert.deepEqual(opened, []);
  });

  it("keeps the opposite side of a long post when a short layer crosses its front", (): void => {
    const missed: number[][] = [];
    for (const scale of [1, 0.1]) {
      // Splitting an axial edge of a prism changes no section. The short
      // layer has a curved cross-section of its own, entirely on the front.
      const postMesh = post([0, -scale, 0], [0, scale, 0], 0.1 * scale, [0, 0, 1]);
      const piece = {
        xs: [-0.02 * scale, 0, 0.02 * scale], ys: [-0.02 * scale, 0, 0.02 * scale],
        placement: { translation: { x: 0, y: 0, z: -0.25 * scale }, turn: BACK, around: "axis" },
      };
      const read = (dense: boolean, flip: boolean, layered: boolean): number => {
        const rows: number[] = dense ? steps(0, 24, 24) : [0, 24];
        const positions: number[] = rows.flatMap((row) =>
          postMesh.positions.slice(3 * row * SIDES, 3 * (row + 1) * SIDES));
        const indices: number[] = [];
        function side(a: number, b: number, c: number, d: number): void {
          if (flip) indices.push(a, b, d, a, d, c);
          else indices.push(a, b, c, b, d, c);
        }
        for (let row: number = 1; row < rows.length; ++row)
          for (let i: number = 0; i < SIDES; ++i) {
            const a: number = (row - 1) * SIDES + i;
            const b: number = (row - 1) * SIDES + (i + 1) % SIDES;
            side(a, b, a + SIDES, b + SIDES);
          }
        if (layered) {
          const base: number = positions.length / 3;
          for (const y of [-0.04, 0.04])
            for (const x of [-0.02, 0, 0.02])
              positions.push(scale * x, scale * y, scale * (x === 0 ? 0.12 : 0.11));
          for (let i: number = base; i < base + 2; ++i) side(i, i + 1, i + 3, i + 4);
        }
        return wrap({ cover: piece }, { positions, indices, rings: { axis: postMesh.ring } }, [], scale)
          .at("cover", 1, 1)[2] / scale;
      };
      for (const flip of [false, true]) {
        const bare: number = read(false, flip, false);
        const dense: number = read(true, flip, true);
        const sparse: number = read(false, flip, true);
        assert.ok(bare < -0.1 && dense < -0.1);
        if (Math.abs(dense - sparse) > 1e-9) missed.push([scale, +flip, dense, sparse]);
      }
    }
    assert.deepEqual(missed, []);
  });

  it("uses declaration order for overlapping pieces but keeps a sewn boundary independent of it", (): void => {
    const differences: number[][] = [];
    for (const scale of [1, 0.1]) {
      const stem = post([0, -scale, 0], [0, scale, 0], scale * 0.15, [0, 0, 1]);
      const wearer = { ...stem, rings: { column: stem.ring } };
      const xs: number[] = steps(-0.26 * scale, 0.26 * scale, 8);
      const ys: number[] = [-0.1 * scale, 0, 0.1 * scale];
      const a = { xs, ys, placement: { translation: { x: 0, y: 0, z: 0.4 * scale }, around: "column" } };
      const b = { xs, ys, placement: { translation: { x: 0, y: 0, z: -0.4 * scale }, turn: BACK, around: "column" } };
      const seams = [["a", -1, "b", 0], ["a", 0, "b", -1]] as const;
      const ab = wrap({ a, b }, wearer, seams, scale);
      const ba = wrap({ b, a }, wearer, seams, scale);
      for (const side of ["a", "b"])
        for (const end of [0, -1]) {
          const move: number = apart(ab.at(side, 1, end), ba.at(side, 1, end)) / scale;
          if (move > 1e-9) differences.push([scale, end, move]);
        }
      const tab = { ...a, xs: [-0.01 * scale, 0, 0.01 * scale] };
      for (const [first, second] of [["left", "right"], ["right", "left"]] as const) {
        const laid = wrap({ [first]: tab, [second]: tab }, wearer, [], scale);
        const gap: number = laid.at(first, 1, 1)[2] - laid.at(second, 1, 1)[2];
        assert.ok(Math.abs(gap / scale - 0.001) <= 1e-9);
      }
    }
    assert.deepEqual(differences, []);
  });

  it("lays a blanket over a barrel that lies along the ground", () => {
    const body = post([0, 0, -1], [0, 0, 1], 0.3, [0, 1, 0]);
    // The sheet lies level above it, its chart's Y along the barrel.
    const cloth = wrap({
      blanket: {
        xs: steps(-0.4, 0.4, 16), ys: steps(-0.5, 0.5, 10),
        placement: { translation: { x: 0, y: 0.6, z: 0 }, turn: { x: -90, y: 0, z: 0 }, around: "barrel" },
      },
    }, { ...body, rings: { barrel: body.ring } }, []);
    for (let row: number = 0; row <= 10; ++row) {
      const [left, middle, right] = [cloth.at("blanket", row, 0), cloth.at("blanket", row, 8), cloth.at("blanket", row, -1)];
      assert.ok(Math.abs(middle[1] - 0.302) < CHORD && Math.abs(middle[0]) < 1e-9);
      assert.ok(Math.abs(Math.abs(middle[2]) - Math.abs(cloth.flat("blanket", row, 8).y)) < 1e-9);
      // 0.4 m round a barrel of 0.302 m end past its side, one on each.
      assert.ok(left[0] * right[0] < 0 && left[1] < 0.302 * cosBinary64(0.4 / 0.302) + CHORD);
    }
  });

  it("runs over a step in a post, down or up from the edge that is held", (): void => {
    const [narrow, wide, half] = [0.1, 0.2, 0.2];
    for (const scale of [1, 0.1]) {
      const lower = post([0, -0.6 * scale, 0], [0, 0, 0], narrow * scale, [0, 0, 1]);
      const upper = post([0, 0, 0], [0, 0.6 * scale, 0], wide * scale, [0, 0, 1]);
      const wearer = {
        positions: [...lower.positions, ...upper.positions],
        indices: [...lower.indices, ...upper.indices.map((k) => k + lower.positions.length / 3)],
        rings: { column: { ...lower.ring, line: [lower.ring.line[0]!, upper.ring.line[1]!] } },
      };
      const xs: number[] = steps(-0.03 * scale, 0.03 * scale, 6);
      const ys: number[] = steps(-half * scale, half * scale, 40);
      for (const [held, free, sign] of [[40, 0, -1], [0, 40, 1]] as const) {
        const { at } = wrap({
          strip: { xs, ys, held, placement: { translation: { x: 0, y: 0, z: 0.4 * scale }, around: "column" } },
        }, wearer, [], scale);
        assert.ok(Math.abs(at("strip", held, 3)[1] + sign * half * scale) < 1e-9);
        // The width of the step is taken from the height. The outline crosses it between two sections, which lie an
        // eighth of the radius apart, instead of square.
        const end: number = at("strip", free, 3)[1] / scale;
        assert.ok(Math.abs(end - sign * (half - (wide - narrow))) < narrow / 8 + 1e-9, String(end));
        for (let row: number = 1; row < ys.length; ++row)
          assert.ok(apart(at("strip", row, 3), at("strip", row - 1, 3)) <= (ys[row]! - ys[row - 1]!) * (1 + 1e-9));
      }
    }
  });

  /** Two upright posts, 0.1 m to each side of the middle, that end at the level 0 below a wider one, or above it. */
  function fork(branch: number, stem: number, scale: number = 1, up: 1 | -1 = 1) {
    const legs = [1, -1].map((side) => post([0.1 * scale * side, -scale * up, 0], [0.1 * scale * side, 0, 0], branch * scale, [0, 0, 1]));
    const trunk = post([0, 0, 0], [0, 0.6 * scale * up, 0], stem * scale, [0, 0, 1]);
    const all = [...legs, trunk];
    const starts: number[] = all.map((_, i) => all.slice(0, i).reduce((sum, { positions }) => sum + positions.length / 3, 0));
    return {
      positions: all.flatMap(({ positions }) => positions),
      indices: all.flatMap(({ indices }, i) => indices.map((k) => k + starts[i]!)),
      rings: { left: legs[0]!.ring, right: legs[1]!.ring, trunk: trunk.ring },
    };
  }

  it.each([["below", 1], ["above", -1]] as const)("lays four pieces round a stem and two branches %s it, each rim round its own branch and no piece stretched", (_, up) => {
    const wrong: unknown[] = [];
    for (const scale of [1, 0.1]) {
      const [branch, stem] = [0.09, 0.19];
      // One piece is a quarter of the stem and half of a branch wide, with a twentieth more than each needs.
      const wide: number = 1.05 * Math.PI * Math.max((stem + 0.004) / 2, branch + 0.004) * scale;
      const xs: number[] = steps(0, wide, 16);
      const ys: number[] = steps(-0.2 * scale, 0.2 * scale, 20);
      const branched: number[] = [...ys.keys()].filter((row) => up * ys[row]! < -1e-9);
      const joined: number[] = [...ys.keys()].filter((row) => up * ys[row]! > -1e-9);
      const [free, held] = up > 0 ? [0, ys.length - 1] : [ys.length - 1, 0];
      const pieces = Object.fromEntries([1, -1].flatMap((side) => [1, -1].map((face) => [
        `${side}${face}`,
        {
          // It is held at its edge on the stem, so that the way over the stem's end is taken from what reaches the branches.
          xs: side * face > 0 ? xs : xs.map((x) => -x).reverse(), ys, held,
          placement: { translation: { x: 0, y: 0, z: 0.4 * scale * face }, turn: face > 0 ? { y: 0, z: 0 } : BACK, around: side > 0 ? "left" : "right" },
        },
      ])));
      // The first column of a piece with positive `side * face` lies in the middle, the last column of the others.
      const [middle, outer] = [(id: string) => id === "11" || id === "-1-1" ? 0 : -1, (id: string) => id === "11" || id === "-1-1" ? -1 : 0];
      const cloth = wrap(pieces, fork(branch, stem, scale, up), [
        ...["1", "-1"].flatMap((side) => {
          const [front, back] = [`${side}1`, `${side}-1`];
          return [
            [front, outer(front), back, outer(back)] as const,
            [front, middle(front), back, middle(back), branched] as const,
          ];
        }),
        ...["1", "-1"].map((face) => [`1${face}`, middle(`1${face}`), `-1${face}`, middle(`-1${face}`), joined] as const),
      ], scale);
      for (const side of [1, -1]) {
        const lane = (id: string, from: number): Point[] => {
          const row: Point[] = [...xs.keys()].map((column) => cloth.at(id, free, column));
          return from === 0 ? row : row.reverse();
        };
        const [front, back] = [`${side}1`, `${side}-1`];
        const rim: Point[] = [...lane(front, middle(front)), ...lane(back, outer(back))];
        for (const [at, expected] of [[side, 1], [-side, 0]] as const) {
          const angles: number[] = rim.map(([x, , z]) => atan2Binary64(z, x - 0.1 * scale * at));
          const turned: number = angles.reduce((sum, angle, i) => {
            const step: number = angles[(i + 1) % angles.length]! - angle;
            return sum + step - 2 * Math.PI * Math.round(step / (2 * Math.PI));
          }, 0) / (2 * Math.PI);
          if (Math.round(Math.abs(turned)) !== expected) wrong.push({ scale, rim: side, round: at, turned });
        }
      }
      // `readGarmentStrip` promises a tube that takes a piece without stretching it. Half of an edge's length more is
      // what the knits of the wearing cases admit at the end of the fit, so a start beyond it is no start at all.
      let worst = { ratio: 0, id: "", row: 0, column: 0 };
      for (const id of Object.keys(pieces)) for (const row of ys.keys()) for (const column of xs.keys())
        for (const [down, along] of [[0, 1], [1, 0], [1, 1]] as const) {
          if (row + down >= ys.length || column + along >= xs.length) continue;
          const [a, b] = [cloth.flat(id, row, column), cloth.flat(id, row + down, column + along)];
          const ratio: number = apart(cloth.at(id, row, column), cloth.at(id, row + down, column + along)) / hypotBinary64(a.x - b.x, a.y - b.y);
          if (ratio > worst.ratio) worst = { ratio, id, row, column };
        }
      if (worst.ratio > 1.5) wrong.push({ scale, ...worst });
    }
    assert.deepEqual(wrong, []);
  });

  it("parts two legs below a body at the middle between them", () => {
    const wearer = fork(0.07, 0.17);
    // Two such widths make a tube of 0.108 m in radius, and the legs stand 0.1 m from the middle.
    const xs: number[] = steps(-0.17, 0.17, 12);
    const ys: number[] = steps(-0.8, 0.2, 20);
    const cloth = wrap(Object.fromEntries([1, -1].flatMap((side) => [1, -1].map((face) => [
      `${side}${face}`,
      {
        xs: side * face > 0 ? xs : xs.map((x) => -x).reverse(), ys,
        placement: { translation: { x: 0.1 * side, y: 0, z: 0.3 * face }, turn: face > 0 ? { y: 0, z: 0 } : BACK, around: side > 0 ? "left" : "right" },
      },
    ]))), wearer, []);
    for (const side of [1, -1]) for (const face of [1, -1]) for (let row: number = 0; row <= 20; ++row) for (let column: number = 0; column <= 12; ++column) {
      // Two cloths of a garment lie 1 mm apart, so each keeps half of it from the middle.
      const [x] = cloth.at(`${side}${face}`, row, column);
      assert.ok(x * side > 0.0005 - 1e-6, `${side} ${face} ${row} ${column}: ${x}`);
    }
  });

  it("brackets the border between two adjacent legs within apart/64 without 24 fixed halvings", () => {
    const wearer = fork(0.07, 0.17);
    const leftRaw: IGarmentRing = prepareGarmentRing(wearer.rings.left)!;
    const rightRaw: IGarmentRing = prepareGarmentRing(wearer.rings.right)!;
    const trunkRaw: IGarmentRing = prepareGarmentRing(wearer.rings.trunk)!;
    const run = (halfWidth: number): { places: Float64Array; calls: number; leftVertices: number } => {
      let calls: number = 0;
      const countedRight: IGarmentRing = {
        ...rightRaw,
        nearest(point, infinite) {
          if (infinite) ++calls;
          return rightRaw.nearest(point, infinite);
        },
      };
      const rings: ReadonlyMap<string, IGarmentRing> = new Map([
        ["left", leftRaw],
        ["right", countedRight],
        ["trunk", trunkRaw],
      ]);
      const xs: number[] = steps(-halfWidth, halfWidth, 4);
      const ys: number[] = steps(-0.5, -0.3, 2);
      const flat: { x: number; y: number }[] = [];
      const panels: string[] = [];
      const indices: number[] = [];
      const addPanel = (name: string, colXs: readonly number[]): void => {
        const base: number = flat.length;
        const cols: number = colXs.length;
        for (let r: number = 0; r < ys.length; ++r)
          for (let c: number = 0; c < cols; ++c) {
            flat.push({ x: colXs[c]!, y: ys[r]! });
            panels.push(name);
            if (r > 0 && c > 0) {
              const a: number = base + (r - 1) * cols + c - 1;
              indices.push(a, a + 1, a + cols + 1, a, a + cols + 1, a + cols);
            }
          }
      };
      // Front and back panels round the left leg so halfWidth = 0.17 produces tube radius ~0.108 m > 0.1 m leg offset.
      addPanel("leftFront", xs);
      addPanel("leftBack", xs.slice().reverse());
      const leftVertices: number = flat.length;
      // Dummy panel on right leg so `left` has `right` in `beside`.
      addPanel("rightFront", [-0.02, 0.02]);
      const placements: Record<string, Placement> = {
        leftFront: { pivot: { x: 0, y: 0 }, turn: { y: 0, z: 0 }, translation: { x: 0.1, y: 0, z: 0.3 }, around: "left" },
        leftBack: { pivot: { x: 0, y: 0 }, turn: BACK, translation: { x: 0.1, y: 0, z: -0.3 }, around: "left" },
        rightFront: { pivot: { x: 0, y: 0 }, turn: { y: 0, z: 0 }, translation: { x: -0.1, y: 0, z: 0.3 }, around: "right" },
      };
      const places: Float64Array = placeGarment({ flat, panels }, placements, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, rings);
      calls = 0;
      wrapGarment({
        topology: { flat, panels, indices, seams: [] },
        placements,
        rings,
        surfaces: [wearer],
        places,
        shut: [],
        held: new Set(),
        gap: 0.002,
        apart: 0.001,
      });
      return { places, calls, leftVertices };
    };
    // Narrow tube (radius ~0.07 m < 0.1 m) never crosses x = 0; wide tube (radius ~0.108 m > 0.1 m) crosses at inner vertices.
    const clear = run(0.08);
    const crossing = run(0.17);
    for (let v: number = 0; v < crossing.leftVertices; ++v) {
      assert.ok(crossing.places[3 * v]! > 0.0005 - 1e-6, `v=${v}: x=${crossing.places[3 * v]}`);
    }
    const extraBorderCalls: number = crossing.calls - clear.calls;
    // Wide tube crosses x = 0 at 6 inner vertices (2 panels * 3 rows); 24 fixed halvings added 6 * 24 = 144 extra calls,
    // while Illinois-safeguarded secant settles all 6 borders within 40 extra calls.
    assert.ok(extraBorderCalls > 0 && extraBorderCalls <= 40, `extraBorderCalls=${extraBorderCalls}`);
  });

  it("keeps unequal branches on their own side below a common section after reflection and renaming", (): void => {
    for (const sign of [1, -1]) {
      const stem = post([0, 0, 0], [0, 0.6, 0], 0.2, [0, 0, 1]);
      const narrow = post([-0.11 * sign, -1, 0], [-0.11 * sign, 0, 0], 0.06, [0, 0, 1]);
      const broad = post([0.11 * sign, -1, 0], [0.11 * sign, 0, 0], 0.08, [0, 0, 1]);
      const all = [stem, narrow, broad];
      const positions: number[] = all.flatMap((part) => part.positions);
      const indices: number[] = all.flatMap((part, i) => part.indices.map((corner) =>
        corner + i * stem.positions.length / 3));
      const small: string = sign > 0 ? "west" : "outer";
      const large: string = sign > 0 ? "east" : "inner";
      const xs = steps(-0.04, 0.04, 4);
      const ys = steps(-0.5, 0.1, 12);
      const a = { xs, ys, placement: { translation: { x: -0.11 * sign, y: 0, z: 0.35 }, around: small } };
      const b = { xs, ys, placement: { translation: { x: 0.11 * sign, y: 0, z: 0.35 }, around: large } };
      const rings = { common: stem.ring, [small]: narrow.ring, [large]: broad.ring };
      const paired = wrap(sign > 0 ? { a, b } : { b, a }, { positions, indices, rings }, []);
      for (const [piece, side, radius] of [["a", -sign, 0.06], ["b", sign, 0.08]] as const) {
        for (let i: number = 0; i < ys.length; ++i) {
          const [x, y, z] = paired.at(piece, i, 2);
          // Beside the branch the cloth goes straight up. Under the stem it goes outwards first, so it ends lower.
          assert.ok(y < ys[i]! + 1e-9);
          assert.ok(x * side > 0 && z > 0);
          if (ys[i]! >= -0.2) continue;
          assert.ok(Math.abs(y - ys[i]!) < 1e-9);
          assert.ok(Math.abs(z - (radius + 0.002)) < CHORD, String([piece, x, y, z]));
        }
        // The stem's front lies at the root of 0.2² - 0.11² over the line of a branch, so between the two sections beside
        // its lower end the cloth goes out by the rest over the branch's radius. 0.6 m in 15 sections, a mean edge of the
        // cloth each, lie 0.04 m apart. What the slant is longer than that is missing at the upper edge.
        const out: number = Math.sqrt(0.2 * 0.2 - 0.11 * 0.11) - radius;
        const top: number = 0.1 - (Math.sqrt(0.04 * 0.04 + out * out) - 0.04);
        assert.ok(Math.abs(paired.at(piece, ys.length - 1, 2)[1] - top) < CHORD, String([piece, top, paired.at(piece, ys.length - 1, 2)]));
      }
    }
  });
});

describe("claimGarmentRings", () => {
  const rings: ReadonlyMap<string, IGarmentRing> = new Map(Object.entries({
    trunk: post([0, 0, 0], [0, 0.5, 0], 0.15, [0, 0, 1]),
    arm: post([0.19, 0.4, 0], [0.25, -0.1, 0], 0.045, [0, 0, 1]),
    leg: post([0.09, -0.8, 0], [0.09, 0, 0], 0.06, [0, 0, 1]),
  }).map(([name, { ring }]) => [name, prepareGarmentRing(ring)!]));

  it("goes on with a part that carries on at the end, and leaves out one that joins at the side", () => {
    const { ownerOf } = claimGarmentRings(rings, ["trunk"]);
    assert.equal(ownerOf({ x: 0, y: 0.2, z: 0.15 }), 0);
    assert.equal(ownerOf({ x: 0.09, y: -0.5, z: 0.06 }), 0);
    assert.equal(ownerOf({ x: 0.27, y: 0.1, z: 0 }), -1);
  });

  it("gives a part that is named to that name", () => {
    const { ownerOf, beside } = claimGarmentRings(rings, ["trunk", "arm", "leg"]);
    assert.equal(ownerOf({ x: 0.27, y: 0.1, z: 0 }), 1);
    assert.equal(ownerOf({ x: 0.09, y: -0.5, z: 0.06 }), 2);
    assert.deepEqual(beside, [[], [], []]);
  });
});

describe("prepareGarmentRing", () => {
  it("has no part where the line is a point or the curve lies on it", () => {
    const { ring } = post([0, 0, 0], [0, 1, 0], 0.1, [0, 0, 1]);
    assert.equal(prepareGarmentRing({ ...ring, line: [ring.line[0]!, ring.line[0]!] }), null);
    assert.equal(prepareGarmentRing({ ...ring, points: [ring.line[0]!, ring.line[0]!, ring.line[0]!] }), null);
  });

  it("goes straight on past both ends and counts its levels from the curve", () => {
    const ring = prepareGarmentRing(post([0, 0, 0], [0, 1, 0], 0.1, [0, 0, 1]).ring)!;
    assert.ok(Math.abs(ring.nearest({ x: 0.1, y: 1.4, z: 0 }, true).level - 0.9) < 1e-12);
    assert.ok(Math.abs(ring.frame(0.9).origin.y - 1.4) < 1e-12);
    assert.equal(ring.nearest({ x: 0.1, y: 1.4, z: 0 }, false).inside, 0);
  });
});
