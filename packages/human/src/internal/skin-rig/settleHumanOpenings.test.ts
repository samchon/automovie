import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import { createHumanClosedGrid } from "../test/skin-rig/createHumanClosedGrid";
import { keepHumanOpeningPatches } from "./keepHumanOpeningPatches";
import { readHumanMouthRimSides } from "./readHumanMouthRimSides";
import { settleHumanOpeningRows } from "./settleHumanOpeningRows";
import { settleHumanOpenings } from "./settleHumanOpenings";
import { splitHumanOpeningRim } from "./splitHumanOpeningRim";
import { traceHumanOpeningRim } from "./traceHumanOpeningRim";
import { trimHumanOpeningRims } from "./trimHumanOpeningRims";

const SIZE: number = 24;
const { positions, indices } = createHumanClosedGrid(SIZE);
const at = (row: number, column: number): number => row * SIZE + column;

function paint(inside: (row: number, column: number) => boolean): Int32Array {
  return Int32Array.from({ length: SIZE * SIZE }, (_, v) => Number(inside(Math.floor(v / SIZE), v % SIZE)));
}

function block(row: number, column: number): boolean {
  return row >= 6 && row <= 12 && column >= 6 && column <= 14;
}

/** Rows whose owner is the label, station the share of the vertex's number and phase zero. */
function rows(labels: Int32Array): Float64Array {
  return Float64Array.from({ length: 3 * labels.length }, (_, i) =>
    [labels[Math.floor(i / 3)]!, Math.floor(i / 3) / labels.length, 0][i % 3]!);
}

describe("openings of a closed skin", (): void => {
  test("settling an island reads its witnessed cut chart before extrapolating from adjacent faces", () => {
    const labels = paint(block);
    const v = at(9, 9);
    labels[v] = 0;
    const source = rows(labels);
    const charts = Float64Array.from({ length: labels.length * 2 }, (_, i) =>
      i % 2 === 0 ? source[3 * (i / 2) + 1]! : 0);
    const { coordinates } = settleHumanOpeningRows({
      positions, indices, owners: ["head.mass", "eye.pocket"], coordinates: new Float64Array(source.length),
      drawing: {
        owners: labels, charts,
        cutCharts: new Map([[v, [1, 2.5, 0.125] as const]]),
        net: {
          rims: {}, splits: [],
          cuts: [{ owner: 1, occurrence: { stock: [0], cutter: [1] }, edges: Int32Array.of(v, v + 1) }],
        },
      },
    }, [["eye.pocket"]]);
    assert.deepEqual([...coordinates.subarray(3 * v, 3 * v + 3)], [1, 2.5, Math.PI / 4]);
    assert.equal(labels[v], 0);
  });
  test("an unused pocket control cannot supply a missing opening or obstruct the globe", () => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const pocket: number[] = [4];
    const coordinates = rows(Int32Array.of(0, 0, 0, 0, 1));
    const settled = settleHumanOpeningRows({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.25, 0.25, 0.25],
      indices: [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0],
      coordinates, owners: ["head.mass", "eye.pocket"],
    }, [["eye.pocket"]], notes, pocket);
    assert.deepEqual(pocket, []);
    assert.deepEqual(settled.incident, []);
    assert.equal(coordinates[12], 1);
    assert.deepEqual(notes.map(({ node, contract }) => [node, contract]), [
      ["eye.pocket", "the skin has each of its openings"],
    ]);
  });

  test.each([16, 32])("registration reuses owned rows and ordered opening corners beside %i remote strips", (extra) => {
    const size = SIZE + extra;
    const grid = createHumanClosedGrid(size);
    const labels = Int32Array.from({ length: size * size }, (_, v) =>
      Number(block(Math.floor(v / size), v % size)));
    const complete = rows(labels);
    let ownerReads = 0;
    const drawing = {
      owners: new Proxy(labels, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++ownerReads;
          return Reflect.get(target, key, target);
        },
      }),
      charts: Float64Array.from({ length: 2 * labels.length }, (_, i) =>
        i % 2 ? 0.25 : i / (2 * labels.length)),
    };
    const packed = settleHumanOpeningRows(
      { ...grid, drawing, coordinates: new Float64Array(complete.length), owners: ["trunk", "eye.pocket"] },
      [["eye.pocket"]],
    );
    assert.equal(ownerReads, labels.length);
    assert.deepEqual(packed.coordinates, complete.map((x, i) => i % 3 === 2 ? Math.PI / 2 : x));
    const expected: number[] = [];
    for (let i = 0; i < grid.indices.length; i += 3) {
      const corners = grid.indices.subarray(i, i + 3);
      if (corners.some((v) => labels[v] === 1)) expected.push(...corners);
    }
    let copiedBytes = 0;
    const counts: number[] = [];
    const openingRows: number[] = [];
    for (const island of [false, true, false]) {
      const drawn = labels.slice();
      if (island)
        for (let row = 8; row <= 10; ++row)
          drawn.fill(0, row * size + 8, row * size + 11);
      const source = rows(drawn);
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const settled = settleHumanOpeningRows(
        { ...grid, coordinates: source, owners: ["trunk", "eye.pocket"] },
        [["eye.pocket"], ["mouth.sac"]], notes, openingRows,
      );
      const all = Array.from(labels.keys());
      const control = all.filter((v) => settled.coordinates[3 * v] === 1);
      assert.deepEqual(openingRows, control);
      // The eye occupies seven rows of nine columns, independent of the
      // length of the surrounding strips and of the repaired island.
      assert.equal(openingRows.length, 7 * 9);
      assert.ok(all.length > openingRows.length);
      assert.deepEqual(notes, [{
        node: "mouth.sac",
        contract: "the skin has each of its openings",
        detail: "No vertex of the skin belongs to mouth.sac. The skin is drawn closed there.",
      }]);
      assert.deepEqual(Int32Array.from(labels, (_, v) => settled.coordinates[3 * v]!), labels);
      if (!island) assert.deepEqual(settled.coordinates, complete);
      if (settled.coordinates.buffer !== source.buffer) copiedBytes += settled.coordinates.byteLength;
      // Include both boundary triangles and the faces wholly inside the former island.
      counts.push(settled.incident.length);
      const retained: number[] = [];
      for (let i = 0; i < settled.incident.length; i += 3) {
        const a = settled.incident[i]!;
        const b = settled.incident[i + 1]!;
        const c = settled.incident[i + 2]!;
        if (labels[a] || labels[b] || labels[c]) retained.push(a, b, c);
      }
      assert.deepEqual(retained, expected);
    }
    assert.deepEqual({ counts, copiedBytes }, { counts: Array(3).fill(expected.length), copiedBytes: 0 });
  });

  for (const size of [SIZE, 2 * SIZE])
    test(`a clean opening reads at most one pass over a grid of side ${size}`, (): void => {
      const grid = createHumanClosedGrid(size);
      const coordinates = rows(Int32Array.from({ length: size * size }, (_, v) =>
        Number(block(Math.floor(v / size), v % size))));
      let reads = 0;
      const triangles = new Proxy(grid.indices, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      });
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const settled = settleHumanOpenings(
        { positions: grid.positions, indices: triangles, coordinates, owners: ["trunk", "mouth.sac"] },
        [["mouth.sac"]], notes,
      );
      assert.deepEqual(settled, coordinates);
      assert.deepEqual(notes, []);
      assert.ok(reads <= grid.indices.length, `${reads} reads for ${grid.indices.length} corners`);
    });

  test("a lost pocket with only two skin rows keeps the address finding after the opening finding", () => {
    const indices = [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0];
    const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
    const coordinates = Float64Array.of(0, 2, 0, 0, 3, 0.25, 1, 4, 0, 1, 5, 0);
    const mesh = { positions, indices, coordinates, owners: ["head.mass", "eye.pocket"] };
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const isolated = settleHumanOpenings(mesh, [["eye.pocket"]], notes);
    // Both dropped vertices first meet vertex zero. Neither can continue
    // the chart from a whole triangle of unchanged skin.
    assert.deepEqual([...isolated], [0, 2, 0, 0, 3, 0.25, 0, 2, 0, 0, 2, 0]);
    assert.deepEqual([...coordinates.slice(6)], [1, 4, 0, 1, 5, 0]);
    assert.deepEqual(notes, [{
      node: "eye.pocket",
      contract: "the skin has each of its openings",
      detail: "No vertex of the skin belongs to eye.pocket. The skin is drawn closed there.",
    }, {
      node: "skin",
      contract: "an address names one vertex",
      detail: "2 vertices at the openings, the first of them vertex 2, have no whole triangle of their new part beside them. They share the address of the nearest vertex, so what is attached there can land on either.",
    }]);
    const direct: IAutoMovieConstructionDiagnostic[] = [];
    const settled = settleHumanOpeningRows(mesh, [["eye.pocket"]], direct);
    assert.deepEqual(settled.coordinates, isolated);
    assert.deepEqual(direct, notes);
    assert.deepEqual(settled.incident, indices);
  });

  test("a lost pocket takes the projected sketch row and carries the missing opening finding", () => {
    const indices = [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0];
    const coordinates = Float64Array.of(0, 2, 0, 0, 3, 0.25, 0, 4, 0, 1, 0, 0);
    for (const [x, station, phase] of [[0.5, 3, 0.125], [0.25, 2.5, 0.0625]] as const) {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0, x, x / 2, 1];
      const result = settleHumanOpenings({
        positions, indices, coordinates, owners: ["head.mass", "eye.pocket"],
      }, [["eye.pocket"]], notes);
      assert.deepEqual([...result], [0, 2, 0, 0, 3, 0.25, 0, 4, 0, 0, station, phase]);
      assert.deepEqual([...coordinates.slice(9)], [1, 0, 0]);
      assert.deepEqual(notes.map(({ node }) => node), ["eye.pocket"]);
    }
  });

  test("a patch of skin inside an opening joins it and a stray patch joins the skin", (): void => {
    const labels: Int32Array = paint((row, column) =>
      (block(row, column) && !(row === 9 && column === 9)) || (row === 20 && column === 20));
    keepHumanOpeningPatches(indices, labels);
    assert.deepEqual(labels, paint(block));
  });

  test("a clean rim stays and a tail one vertex wide goes", (): void => {
    const clean: Int32Array = paint(block);
    trimHumanOpeningRims(indices, clean);
    assert.deepEqual(clean, paint(block));
    const tail: Int32Array = paint((row, column) => block(row, column) || (row === 9 && column > 14 && column < 18));
    trimHumanOpeningRims(indices, tail);
    assert.deepEqual(tail, paint(block));
  });

  test("two equally long runs at a pole keep the one with the least vertex in either winding", (): void => {
    // Two circles between two poles. The two patches span both circles and
    // leave two unlabelled vertices between them at either end.
    for (const backwards of [false, true]) {
      const triangles: number[] = [];
      const labels: Int32Array = new Int32Array(22);
      for (let v = 0; v < 10; ++v) {
        const next: number = (v + 1) % 10;
        triangles.push(20, v, next, next, v, v + 10, next, v + 10, next + 10, 21, next + 10, v + 10);
        if (v % 5 < 3) labels[v] = labels[v + 10] = v < 5 ? 1 : 2;
      }
      trimHumanOpeningRims(backwards ? triangles.reverse() : triangles, labels);
      assert.deepEqual([...labels.keys()].filter((v) => labels[v]), [0, 1, 2, 10, 11, 12]);
    }
  });

  test("a skin channel one vertex wide leaves one rim on both sides", (): void => {
    const labels: Int32Array = paint((row, column) => block(row, column) && !(row < 10 && column === 9));
    trimHumanOpeningRims(indices, labels);
    keepHumanOpeningPatches(indices, labels);
    for (const side of [0, 1]) {
      const links: Map<number, number[]> = traceHumanOpeningRim(indices, (v) => labels[v] === side);
      assert.ok(links.size > 0);
      assert.ok(splitHumanOpeningRim(positions, links, [...links.keys()]));
    }
  });

  test("ragged borders settle to one loop on both sides and never lose their core", (): void => {
    for (let seed = 1; seed <= 8; ++seed) {
      const labels: Int32Array = paint((row, column) =>
        AutoMovieGeometryMath.hypot(row - 11, column - 11) + 2 * AutoMovieGeometryMath.sin(13 * seed * row + 7 * column) < 7);
      const settled: Float64Array = settleHumanOpenings(
        { positions, indices, coordinates: rows(labels), owners: ["trunk", "mouth.sac"] }, [["mouth.sac"]],
      );
      assert.equal(settled[3 * at(11, 11)], 1, `seed ${seed}`);
      const stations: number[] = Array.from({ length: labels.length }, (_, v) => settled[3 * v + 1]!);
      assert.equal(new Set(stations).size, labels.length, `seed ${seed}: every address names one vertex`);
      for (const side of [0, 1]) {
        const links: Map<number, number[]> = traceHumanOpeningRim(indices, (v) => settled[3 * v] === side);
        assert.ok(splitHumanOpeningRim(positions, links, [...links.keys()]));
      }
    }
  });

  test("an island wider than a rim can fill its interior and lose an adjacent tail", () => {
    // None of the six faces at the centre touched an opening before filling.
    const labels = paint((row, column) =>
      (block(row, column) && !(row >= 8 && row <= 10 && column >= 8 && column <= 10)) ||
      (row === 9 && column > 14 && column < 18));
    const settled = settleHumanOpenings(
      { positions, indices, coordinates: rows(labels), owners: ["trunk", "eye.pocket"] }, [["eye.pocket"]],
    );
    assert.deepEqual(Int32Array.from(labels, (_, v) => settled[3 * v]!), paint(block));
  });

  test("a changed vertex joins the opening at an address of its own and the drawn rows stay", (): void => {
    const labels: Int32Array = paint((row, column) => block(row, column) && !(row === 9 && column === 9));
    const drawn: Float64Array = rows(labels);
    const settled: Float64Array = settleHumanOpenings(
      { positions, indices, coordinates: drawn, owners: ["trunk", "eye.pocket"] }, [["eye.pocket"]],
    );
    const v: number = 3 * at(9, 9);
    assert.equal(settled[v], 1);
    // The chart is linear over the grid, so it runs on to the vertex's own share.
    assert.ok(Math.abs(settled[v + 1]! - at(9, 9) / labels.length) <= 1e-12);
    assert.equal(drawn[v], 0);
  });

  test("two parts of one opening share its rim and keep their own rows", (): void => {
    const halves: Int32Array = paint(block).map((label, v) => (label && v % SIZE > 9 ? 2 : label));
    const settled: Float64Array = settleHumanOpenings(
      { positions, indices, coordinates: rows(halves), owners: ["trunk", "mouth.slit", "mouth.sac"] },
      [["mouth.slit", "mouth.sac"]],
    );
    assert.deepEqual(settled, rows(halves));
  });

  test("an opening without a surface is named and the others settle", (): void => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const drawn: Float64Array = rows(paint(block));
    assert.deepEqual(settleHumanOpenings(
      { positions, indices, coordinates: drawn, owners: ["trunk", "mouth.sac"] }, [["mouth.sac"], ["eye.pocket"]], notes,
    ), drawn);
    assert.deepEqual(notes.map(({ node }) => node), ["eye.pocket"]);
  });
});

describe("rim of an opening", (): void => {
  const labels: Int32Array = paint(block);

  test("the rim follows the border and its paths meet at the lateral ends", (): void => {
    const links: Map<number, number[]> = traceHumanOpeningRim(indices, (v) => labels[v] === 1);
    // A block of 7 by 9 vertices has 28 on its border.
    assert.equal(links.size, 28);
    const [a, b] = splitHumanOpeningRim(positions, links, [...links.keys()])!;
    assert.equal(a[0], b[0]);
    assert.equal(a.at(-1), b.at(-1));
    assert.equal(a[0]! % SIZE, 6);
    assert.equal(a.at(-1)! % SIZE, 14);
    assert.equal(new Set([...a, ...b]).size, 28);
  });

  test("a neck of one edge is no rim and an open or double loop has no two paths", (): void => {
    const pair: Set<number> = new Set([at(3, 3), at(3, 4)]);
    assert.equal(traceHumanOpeningRim(indices, (v) => pair.has(v)).size, 0);
    assert.equal(splitHumanOpeningRim(positions, new Map([[1, [2]], [2, [1]]]), [1, 2]), null);
    const loops: Map<number, number[]> = traceHumanOpeningRim(
      indices, (v) => labels[v] === 1 || (v % SIZE > 17 && v % SIZE < 21 && v < 4 * SIZE),
    );
    assert.equal(splitHumanOpeningRim(positions, loops, [...loops.keys()]), null);
  });

  test("lids and lips round a double loop keep no path and are named", (): void => {
    const torn: Float64Array = rows(paint((row, column) => block(row, column) || (column > 17 && column < 21 && row < 4)));
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const { margins } = deriveHumanLidMargins(
      { positions, indices, coordinates: torn, owners: ["head.mass", "eye.pocket"] }, notes,
    );
    assert.equal(margins.size, 0);
    const sides: Int8Array = readHumanMouthRimSides(
      Array.from(indices), torn, ["head.mass", "mouth.sac"], positions, notes,
    );
    assert.ok(sides.every((side) => side === 0));
    assert.deepEqual(notes.map(({ node }) => node), ["eye.right", "mouth"]);
  });

  test("without a shelf the rim of the pocket is the margin of both lids", (): void => {
    const { margins, influence } = deriveHumanLidMargins({
      positions, indices, coordinates: rows(labels), owners: ["head.mass", "eye.pocket"],
    });
    assert.deepEqual([...margins.keys()], [1]);
    const [a, b] = margins.get(1)!;
    assert.deepEqual(new Set([...a, ...b]), new Set(influence.keys()));
    assert.equal(influence.size, 28);
    assert.ok([...influence.values()].every((share) => share === 1));
  });

  test("the lips are the upper and lower path of the rim on the skin", (): void => {
    const sides: Int8Array = readHumanMouthRimSides(
      Array.from(indices), rows(labels), ["head.mass", "mouth.sac"], positions,
    );
    const heights = (side: number): number[] =>
      [...sides].flatMap((value, v) => (value === side ? [Math.floor(v / SIZE)] : []));
    assert.equal(Math.max(...heights(1)), 13);
    assert.equal(Math.min(...heights(-1)), 5);
    assert.ok(Math.min(...heights(1)) > Math.min(...heights(-1)));
    sides.forEach((side, v) => { if (side) assert.equal(labels[v], 0); });
  });
});
