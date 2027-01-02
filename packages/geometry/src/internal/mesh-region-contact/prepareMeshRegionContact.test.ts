import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { throwsError } from "@automovie/config";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { countArrayElements } from "../test/countArrayElements";
import type { IRegionContactMeasurement } from "./IRegionContactMeasurement";
import type { IRegionContactPocket } from "./IRegionContactPocket";
import type { IMeshRegionSurface } from "./IMeshRegionSurface";
import type { IMeshRegionContact } from "./IMeshRegionContact";
import { prepareMeshRegionContact } from "./prepareMeshRegionContact";

/** Metres within which the faces of these tests touch. */
const MARGIN: number = 0.001;

describe("prepareMeshRegionContact", (): void => {
  it("measures a fixed pose repeatedly without including a clock in its contact evidence", (): void => {
    const surface = join([
      { region: 0, ...sheet(1, 1, 0, false) },
      { region: 1, ...sheet(1, 1, MARGIN / 2, true) },
    ]);
    const query = prepareMeshRegionContact(surface, MARGIN);
    const first = query.measure(surface.positions);
    assert.equal("milliseconds" in first, false);
    assert.equal(first.pairs.length, 1);
    assert.equal(first.pairs[0]!.contactArea, 1);
    assert.equal(first.pairs[0]!.crossings, 0);
    assert.deepEqual(query.measure(surface.positions).pairs, first.pairs);
  });

  it("keeps an exterior tip out of a closed edge and vertex in either face order", (): void => {
    const unit: number = 1 / 256;
    const readings: (IRegionContactPocket | null)[] = [];
    for (const height of [0, -5])
      for (const order of [
        [0, 2, 1, 0, 1, 3],
        [0, 1, 3, 0, 2, 1],
      ]) {
        const surface: IMeshRegionSurface = join([
          {
            region: 0,
            positions: [
              0, 0, -4,
              0, 0, 4,
              6, 0, 0,
              6, 6, 0,
            ].map((value: number): number => unit * value),
            indices: [...order, 0, 3, 2, 1, 2, 3],
          },
          {
            region: 1,
            positions: [
              -2, 1, height,
              4, -1, 0,
              4, -1, 0.5,
            ].map((value: number): number => unit * value),
            indices: [0, 1, 2],
          },
        ]);
        const [pair]: IRegionContactMeasurement["pairs"] = prepareMeshRegionContact(surface, MARGIN).measure(
          surface.positions,
        ).pairs;
        assert.equal(pair!.crossings, 2);
        readings.push(pair!.pockets![1]);
      }
    assert.deepEqual(readings, [null, null, null, null]);
  });

  it("keeps a remote corner out of a deep pocket search", (): void => {
    const plane: Omit<IPiece, "region"> = sheet(18, 0.04 / 18, 0, false);
    const surface: IMeshRegionSurface = join([
      { region: 0, ...plane },
      { region: 1, ...cup(0.003, 0.001, 0.002, 0.004) },
    ]);
    const query: IMeshRegionContact =
      prepareMeshRegionContact(surface, MARGIN);
    const centreZ: number = plane.positions.length + 2;
    function reads(depth: number, reader: IMeshRegionContact = query): number {
      let count: number = 0;
      const posed: ArrayLike<number> = {
        ...surface.positions,
        length: surface.positions.length,
        [centreZ]: -depth,
        get 0(): number {
          ++count;
          return surface.positions[0]!;
        },
      };
      const [pair]: IRegionContactMeasurement["pairs"] = reader.measure(posed).pairs;
      assert.ok(Math.abs(pair!.depth! - depth) < 1e-12);
      return count;
    }
    const deep = reads(0.024);
    const shallow = reads(0.002);
    const again = [reads(0.024), reads(0.002)];
    // Corner zero belongs to two triangles. Building reads each twice
    // instead of once. The first self refit reads both instead of one copy.
    assert.equal(deep, shallow + 3, JSON.stringify({ deep, shallow, again }));
    assert.deepEqual(again, [shallow, shallow]);
    assert.equal(shallow, 7);
    const reversed = prepareMeshRegionContact(surface, MARGIN);
    assert.equal(reads(0.002, reversed), deep);
    assert.equal(reads(0.024, reversed), shallow);
  });

  it("does not flood a crossing pocket beyond the opposing rim", (): void => {
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(4, 0.01, 0, false) },
      {
        region: 1,
        positions: [
          0.002, 0.003, -0.002,
          0.002, 0.009, 0.004,
          0.045, 0.003, -0.002,
        ],
        indices: [0, 1, 2],
      },
    ]);
    const [pair]: IRegionContactMeasurement["pairs"] = prepareMeshRegionContact(surface, MARGIN).measure(
      surface.positions,
    ).pairs;
    assert.ok(pair!.crossings > 0);
    assert.ok(Math.abs(pair!.depth! - 0.002) < 1e-12, String(pair!.depth));
  });

  it("recognizes an open fan even through an interior incident face", (): void => {
    for (const order of [
      [0, 2, 3, 0, 1, 2, 0, 3, 4],
      [0, 3, 4, 0, 1, 2, 0, 2, 3],
    ]) {
      const surface: IMeshRegionSurface = join([
        {
          region: 0,
          positions: [
            0.02, 0.003, 0,
            0.02, 0.02, 0,
            -0.02, 0.02, 0,
            -0.02, -0.02, 0,
            0.02, -0.02, 0,
          ],
          indices: order,
        },
        {
          region: 1,
          positions: [
            0.002, 0.003, -0.002,
            0.002, 0.009, 0.004,
            0.045, 0.003, -0.002,
          ],
          indices: [0, 1, 2],
        },
      ]);
      const [pair]: IRegionContactMeasurement["pairs"] = prepareMeshRegionContact(surface, MARGIN).measure(
        surface.positions,
      ).pairs;
      assert.ok(pair!.crossings > 0);
      assert.ok(Math.abs(pair!.depth! - 0.002) < 1e-12, String(pair!.depth));
    }
  });

  it("reads a cone pressed through a sheet as one pair at the tip's depth", (): void => {
    const depth: number = 0.006;
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(4, 0.01, 0, false) },
      { region: 1, ...cone(0.004, 0.006, -depth, [0.004, 0.006]) },
    ]);
    const query: IMeshRegionContact = prepareMeshRegionContact(surface, MARGIN);
    const measured: IRegionContactMeasurement = query.measure(
      surface.positions,
    );
    assert.equal(measured.pairs.length, 1);
    const [pair]: IRegionContactMeasurement["pairs"] = measured.pairs;
    assert.deepEqual(pair!.regions, ["sheet", "cone"]);
    assert.ok(pair!.crossings > 0);
    assert.ok(pair!.crossingArea > 0);
    assert.ok(pair!.contactArea > 0);
    // The tip lies straight below the sheet's face, so its depth is exact.
    assert.ok(Math.abs(pair!.depth! - depth) < 1e-12, `${pair!.depth}`);
    assert.ok(
      pair!.triangles.every(
        (t: number): boolean =>
          query.triangleRegions[t] === 0 || query.triangleRegions[t] === 1,
      ),
    );
  });

  it("measures the depth of the deepest vertex, not the crossing corners", (): void => {
    // A ring of corners at a shallow depth around a deeper centre.
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(4, 0.01, 0, false) },
      { region: 1, ...cup(0.003, 0.006, 0.009, 0.004) },
    ]);
    const measured: IRegionContactMeasurement = prepareMeshRegionContact(
      surface,
      MARGIN,
    ).measure(surface.positions);
    assert.equal(measured.pairs.length, 1);
    assert.ok(Math.abs(measured.pairs[0]!.depth! - 0.009) < 1e-12);
  });

  it("keeps both deepest vertices in region order through a refit", (): void => {
    const plane: Omit<IPiece, "region"> = sheet(4, 0.01, 0, false);
    const shifted: number[] = plane.positions.map(
      (x: number, i: number): number => i % 3 === 0 ? x + 0.1 : x,
    );
    const surface: IMeshRegionSurface = join([
      { region: 0, ...plane },
      { region: 1, ...cone(0.004, 0.006, -0.006, [0.004, 0.006]) },
      { region: 1, positions: shifted, indices: plane.indices },
      { region: 0, ...cone(0.004, 0.006, -0.003, [0.104, 0.006]) },
    ]);
    const query: IMeshRegionContact = prepareMeshRegionContact(surface, MARGIN);
    const first: IRegionContactMeasurement = query.measure(surface.positions);
    const raised: Float64Array = Float64Array.from(surface.positions);
    raised[3 * 63 + 2] = 0.002;
    const second: IRegionContactMeasurement = query.measure(raised);
    assert.equal(first.pairs[0]!.pockets?.[0]?.vertex, 63);
    assert.equal(first.pairs[0]!.pockets?.[1]?.vertex, 25);
    assert.ok(Math.abs(first.pairs[0]!.pockets![0]!.depth - 0.003) < 1e-12);
    assert.ok(Math.abs(first.pairs[0]!.pockets![1]!.depth - 0.006) < 1e-12);
    assert.equal(second.pairs[0]!.pockets?.[0], null);
    assert.equal(second.pairs[0]!.pockets?.[1]?.vertex, 25);
    assert.equal(first.pairs[0]!.depth, second.pairs[0]!.depth);
  });

  it("uses the first regional copy of a shared tip in either face order", (): void => {
    const tips: number[] = [];
    for (const reverse of [false, true]) {
      const piece: Omit<IPiece, "region"> = cone(0.004, 0.006, -0.006, [0.004, 0.006]);
      const tip: number[] = piece.positions.slice(0, 3);
      const copy: number = piece.positions.length / 3;
      piece.positions.push(...tip);
      for (let at: number = 0; at < piece.indices.length; at += 3)
        if ((at % 6 === 0) === reverse) piece.indices[at] = copy;
      const surface: IMeshRegionSurface = join([
        { region: 0, ...sheet(4, 0.01, 0, false) },
        { region: 0, positions: tip, indices: [] },
        { region: 1, ...piece },
      ]);
      const vertices: (number | null)[] = new Array<number | null>(
        surface.vertexRegions.length,
      ).fill(null);
      for (const v of [25, 26, 26 + copy]) vertices[v] = 0;
      surface.physicalVertices = { sources: [{ domain: "tip", id: 1 }], vertices };
      const result: IRegionContactMeasurement =
        prepareMeshRegionContact(surface, MARGIN).measure(surface.positions);
      const pocket: IRegionContactPocket = result.pairs[0]!.pockets![1]!;
      assert.ok(Math.abs(pocket.depth - 0.006) < 1e-12);
      tips.push(pocket.vertex);
    }
    assert.deepEqual(tips, [26, 26]);
  });

  it("does not give a region another region's deepest corner", (): void => {
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(4, 0.01, 0, false) },
      { region: 1, ...cone(0.004, 0.006, -0.006, [0.004, 0.006]) },
    ]);
    surface.vertexRegions[25] = 0;
    const measured: IRegionContactMeasurement =
      prepareMeshRegionContact(surface, MARGIN).measure(surface.positions);
    assert.ok(measured.pairs[0]!.crossings > 0);
    assert.equal(measured.pairs[0]!.depth, null);
    assert.deepEqual(measured.pairs[0]!.pockets, [null, null]);
  });

  it("follows a connected pocket however deep it goes", (): void => {
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(4, 0.01, 0, false) },
      { region: 1, ...cup(0.003, 0.001, 0.06, 0.004) },
    ]);
    const [pair]: IRegionContactMeasurement["pairs"] = prepareMeshRegionContact(surface, MARGIN).measure(
      surface.positions,
    ).pairs;
    assert.ok(Math.abs(pair!.depth! - 0.06) < 1e-12, String(pair!.depth));
  });

  it("keeps face ordinals in a witness even when its regions are reversed", (): void => {
    const z: number = MARGIN / 2;
    const positions: number[] = [
      0, 0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, z, 0, 1, z, 1, 0, z,
    ];
    for (const corners of [
      [1, 1, 1, 0, 0, 0],
      [0, 1, 1, 1, 0, 0],
      [1, 0, 2, 0, 2, 1],
    ]) {
      const query: IMeshRegionContact = prepareMeshRegionContact({
        positions,
        indices: [0, 1, 2, 3, 4, 5],
        regions: ["a", "b", "c"],
        vertexRegions: Int32Array.from(corners),
      }, MARGIN);
      assert.deepEqual(Array.from(query.triangleRegions), [1, 0]);
      const { pairs } = query.measure(positions);
      assert.equal(pairs.length, 1);
      assert.deepEqual(pairs[0]!.regions, ["a", "b"]);
      assert.deepEqual(pairs[0]!.witness, { triangle: 0, other: 1, kind: "facing" });
      assert.equal(pairs[0]!.crossings, 0);
    }
  });

  it("counts sheets facing within a millimetre as contact without crossing", (): void => {
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(4, 0.01, 0, false) },
      { region: 1, ...sheet(4, 0.01, 0.0005, true) },
    ]);
    const measured: IRegionContactMeasurement = prepareMeshRegionContact(
      surface,
      MARGIN,
    ).measure(surface.positions);
    assert.equal(measured.pairs.length, 1);
    const [pair]: IRegionContactMeasurement["pairs"] = measured.pairs;
    assert.equal(pair!.crossings, 0);
    assert.equal(pair!.depth, 0);
    assert.equal(pair!.crossingArea, 0);
    // Every triangle of both sheets faces the other: one sheet's area.
    assert.ok(Math.abs(pair!.contactArea - 0.04 * 0.04) < 1e-15);
  });

  it("reports nothing for regions apart", (): void => {
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(4, 0.01, 0, false) },
      { region: 1, ...sheet(4, 0.01, 0.005, true) },
    ]);
    assert.deepEqual(
      prepareMeshRegionContact(surface, MARGIN).measure(surface.positions).pairs,
      [],
    );
  });

  it("measures posed positions against the rest it was prepared on", (): void => {
    const rest: IMeshRegionSurface = join([
      { region: 0, ...sheet(4, 0.01, 0, false) },
      { region: 1, ...cone(0.004, 0.009, 0.002, [0.004, 0.006]) },
    ]);
    const query: IMeshRegionContact = prepareMeshRegionContact(rest, MARGIN);
    assert.deepEqual(query.measure(rest.positions).pairs, []);
    // The cone lowered by eight millimetres presses its tip six below.
    const posed: number[] = Array.from(rest.positions);
    for (let v: number = 25; v < posed.length / 3; ++v)
      posed[3 * v + 2] = posed[3 * v + 2]! - 0.008;
    const [pair]: IRegionContactMeasurement["pairs"] = query.measure(posed).pairs;
    assert.ok(Math.abs(pair!.depth! - 0.006) < 1e-12);
  });

  it("reads a region crossing itself by its deepest crossing corner", (): void => {
    // The cone crosses one sheet triangle, below whose face its tip lies.
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(4, 0.01, 0, false) },
      { region: 0, ...cone(0.004, 0.006, -0.003, [0.003, 0.007]) },
    ]);
    const [pair]: IRegionContactMeasurement["pairs"] = prepareMeshRegionContact(surface, MARGIN).measure(
      surface.positions,
    ).pairs;
    assert.deepEqual(pair!.regions, ["sheet", "sheet"]);
    assert.ok(pair!.crossings > 0);
    assert.ok(Math.abs(pair!.depth! - 0.003) < 1e-12);
  });

  it("separates a welded fold from a true crossing and a winding conflict", (): void => {
    // Duplicate both edge endpoints. The fourth vertex crosses the common
    // edge in the same plane, without becoming a non-neighbour.
    const rest: number[] = [0, 0, 0, 2, 0, 0, 0, 2, 0, 2, 0, 0, 0, 0, 0, 1, -1, 0];
    const posed: number[] = rest.slice();
    posed[16] = 0.5;
    for (const indices of [[0, 1, 2, 3, 4, 5], [3, 4, 5, 0, 1, 2]]) {
      const query: IMeshRegionContact = prepareMeshRegionContact({
        regions: ["strip"], vertexRegions: new Int32Array(6), positions: rest, indices,
      }, MARGIN);
      const open: IRegionContactMeasurement = query.measure(rest);
      const fold: IRegionContactMeasurement = query.measure(posed);
      assert.deepEqual(fold.pairs, []);
      for (const triangle of [0, 1]) {
        assert.deepEqual(open.inspect(triangle), {
          openEdges: 2, invalidEdges: 0, folds: 0, collapsed: false,
        });
        assert.deepEqual(fold.inspect(triangle), {
          openEdges: 2, invalidEdges: 0, folds: 1, collapsed: false,
        });
      }
    }
    const wrong: IRegionContactMeasurement = prepareMeshRegionContact({
      regions: ["strip"], vertexRegions: new Int32Array(6), positions: rest,
      indices: [0, 1, 2, 4, 3, 5],
    }, MARGIN).measure(rest);
    assert.equal(wrong.inspect(0).invalidEdges, 1);
    assert.equal(wrong.inspect(1).folds, 0);
    assert.throws(() => wrong.inspect(-1), /triangle/u);
    assert.throws(() => wrong.inspect(2), /triangle/u);
  });

  it("reuses prepared face-edge adjacency across poses in inspect while detecting new folds", (): void => {
    const rest: number[] = [0, 0, 0, 2, 0, 0, 0, 2, 0, 2, 0, 0, 0, 0, 0, 1, -1, 0];
    const posed: number[] = rest.slice();
    posed[16] = 0.5;
    const query: IMeshRegionContact = prepareMeshRegionContact({
      regions: ["strip"],
      vertexRegions: new Int32Array(6),
      positions: rest,
      indices: [0, 1, 2, 3, 4, 5],
    }, MARGIN);
    const open: IRegionContactMeasurement = query.measure(rest);
    const fold: IRegionContactMeasurement = query.measure(posed);
    const firstAllocs: number = countArrayElements(() => {
      assert.deepEqual(open.inspect(0), { openEdges: 2, invalidEdges: 0, folds: 0, collapsed: false });
    });
    assert.equal(firstAllocs, 6);
    const secondAllocs: number = countArrayElements(() => {
      assert.deepEqual(fold.inspect(0), { openEdges: 2, invalidEdges: 0, folds: 1, collapsed: false });
    });
    assert.equal(secondAllocs, 0);
  });

  it("rejects lossy index conversion before assigning regions", (): void => {
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(1, 1, 0, false) },
    ]);
    for (const index of [0.5, 0x100000000, -1])
      assert.throws(
        (): IMeshRegionContact => prepareMeshRegionContact({
          ...surface,
          indices: [index, 1, 2],
        }, MARGIN),
        /indexes a vertex/u,
      );
  });

  it("finds the legs of a bent tube in each other at the depth of their overlap", (): void => {
    // A hairpin of a thick tube, whose axes stand nearer than two radii.
    const [radius, apart]: [number, number] = [0.04, 0.06];
    const path: number[][] = [];
    for (let k: number = 0; k <= 10; ++k) path.push([-apart / 2, 0.03 * k, 0]);
    for (let k: number = 1; k < 8; ++k) path.push([
      (-apart / 2) * AutoMovieGeometryMath.cos((Math.PI * k) / 8), 0.3 + (apart / 2) * AutoMovieGeometryMath.sin((Math.PI * k) / 8), (Math.PI * k) / 8,
    ]);
    for (let k: number = 10; k >= 0; --k) path.push([apart / 2, 0.03 * k, Math.PI]);
    const { positions, indices } = tube(path, radius);
    const surface: IMeshRegionSurface = {
      positions,
      indices,
      regions: ["up", "bend", "down"],
      vertexRegions: Int32Array.from({ length: positions.length / 3 }, (_, v): number => {
        const ring: number = Math.floor(v / SIDES);
        return ring <= 10 ? 0 : ring < path.length - 11 ? 1 : 2;
      }),
    };
    const pair = prepareMeshRegionContact(surface, MARGIN).measure(positions).pairs
      .find(({ regions }): boolean => regions[0] === "up" && regions[1] === "down")!;
    const depth: number = 2 * radius - apart;
    assert.ok(Math.abs(pair.depth! - depth) <= 0.01 * depth, String(pair.depth));
    for (const pocket of pair.pockets!) assert.ok(Math.abs(pocket!.depth - depth) <= 0.01 * depth);
  });

  it("tells how far an arm comes through a sleeve", (): void => {
    const along = (x: number, from: number, to: number): number[][] =>
      Array.from({ length: 21 }, (_, k): number[] => [x, from + ((to - from) * k) / 20, 0]);
    const [arm, sleeve, aside]: [number, number, number] = [0.04, 0.05, 0.02];
    for (const shift of [0, aside]) {
      const surface: IMeshRegionSurface = join([
        { region: 0, ...tube(along(0, -0.4, 0.4), arm) },
        { region: 1, ...tube(along(shift, -0.1, 0.1), sleeve) },
      ]);
      const { pairs } = prepareMeshRegionContact(surface, MARGIN).measure(surface.positions);
      if (shift === 0) {
        assert.deepEqual(pairs, []);
        continue;
      }
      const depth: number = aside + arm - sleeve;
      assert.ok(Math.abs(pairs[0]!.pockets![1]!.depth - depth) <= 0.01 * depth, String(pairs[0]!.pockets![1]!.depth));
    }
  });

  it("reads how far the outer wall of a hollow comes through its inner wall, whatever the size of the hollow", (): void => {
    for (const size of [0.03, 0.3]) {
      const surface: IMeshRegionSurface = thickCup(size, 0.005, 0.001);
      const [pair]: IRegionContactMeasurement["pairs"] =
        prepareMeshRegionContact(surface, MARGIN / 10).measure(surface.positions).pairs
          .filter(({ crossings }): boolean => crossings > 0);
      assert.deepEqual(pair!.regions, ["outer", "inner"]);
      assert.equal(pair!.pockets![0]?.vertex, DENT);
      assert.ok(Math.abs(pair!.depth! - 0.001) < 1e-12, String(pair!.depth));
    }
  });

  it("reads a rod through the floor of a hollow only where the rod lies in the floor", (): void => {
    const [size, wall]: [number, number] = [0.03, 0.005];
    const cup: IMeshRegionSurface = thickCup(size, wall, -0.002);
    // Rings of the rod below the floor, in it and in the hollow above it.
    const rings: readonly number[] = [-0.001, 0.4 * wall, size];
    const first: number = cup.positions.length / 3;
    const positions: number[] = Array.from(cup.positions);
    const indices: number[] = Array.from(cup.indices);
    for (const z of rings)
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const)
        positions.push(0.002 * x, 0.002 * y, z);
    const quad = (a: number, b: number, c: number, d: number): void => {
      indices.push(first + a, first + b, first + c, first + a, first + c, first + d);
    };
    quad(0, 3, 2, 1);
    quad(8, 9, 10, 11);
    for (let ring: number = 0; ring < 8; ring += 4)
      for (let k: number = 0; k < 4; ++k)
        quad(ring + k, ring + (k + 1) % 4, ring + 4 + (k + 1) % 4, ring + 4 + k);
    const { pairs } = prepareMeshRegionContact({
      positions,
      indices,
      regions: ["outer", "inner", "rod"],
      vertexRegions: Int32Array.from(
        { length: positions.length / 3 },
        (_, v): number => cup.vertexRegions[v] ?? 2,
      ),
    }, MARGIN / 10).measure(positions);
    for (const [region, depth] of [["outer", 0.4 * wall], ["inner", 0.6 * wall]] as const) {
      const pair = pairs.find(({ regions }): boolean => regions[0] === region && regions[1] === "rod")!;
      assert.ok(Math.abs(pair.pockets![1]!.depth - depth) < 1e-12, `${region} ${pair.pockets![1]!.depth}`);
    }
  });

  it("moves the trees of its regions from pose to pose and measures as a new query does", (): void => {
    // A closed cone through the floor of a closed cup, so either side asks for the other's place.
    const cup: IMeshRegionSurface = thickCup(0.03, 0.005, -0.002);
    const first: number = cup.positions.length / 3;
    const piece: Omit<IPiece, "region"> = cone(0.004, 0.02, 0.002, [0.004, 0.006]);
    const centre: number = piece.positions.length / 3;
    piece.positions.push(0.004, 0.006, 0.02);
    for (let k: number = 1; k < centre; ++k) piece.indices.push(centre, k, 1 + (k % (centre - 1)));
    const rest: number[] = [...Array.from(cup.positions), ...piece.positions];
    const surface: IMeshRegionSurface = {
      positions: rest,
      indices: [...Array.from(cup.indices), ...piece.indices.map((v: number): number => v + first)],
      regions: ["outer", "inner", "cone"],
      vertexRegions: Int32Array.from({ length: rest.length / 3 }, (_, v): number => cup.vertexRegions[v] ?? 2),
    };
    const moved = (x: number, z: number): number[] =>
      rest.map((p: number, at: number): number =>
        at < 3 * first || at % 3 === 1 ? p : p + (at % 3 === 0 ? x : z));
    const query: IMeshRegionContact = prepareMeshRegionContact(surface, MARGIN / 10);
    const measured: IRegionContactMeasurement["pairs"][] = [];
    const made = (pose: number[]): number =>
      countArrayElements((): void => {
        measured.push(query.measure(pose).pairs);
      });
    const poses: number[][] = [moved(0, 0), moved(0, 0.01), moved(0.003, 0.001), moved(-0.002, -0.001)];
    const [building, apart, ...later]: number[] = poses.map(made);
    assert.deepEqual(measured[1], []);
    assert.ok(building! > apart!, `${building} elements to build, ${apart} to measure a pose apart`);
    const replay = poses.map(made);
    assert.deepEqual(measured.slice(poses.length), measured.slice(0, poses.length));
    poses.forEach((pose: number[], k: number): void => {
      if (k !== 1) assert.ok(measured[k]!.some(({ depth }): boolean => depth !== null && depth > 0));
      assert.deepEqual(measured[k], prepareMeshRegionContact(surface, MARGIN / 10).measure(pose).pairs);
    });
    // The second measurement retains one XYZ copy for subsequent refits.
    const steady = apart! - rest.length;
    assert.deepEqual(later, [steady, steady], JSON.stringify({ building, apart, later, replay }));
    assert.deepEqual(replay, poses.map(() => steady));
  });

  it("refuses a pose or a region map of another vertex count", (): void => {
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(2, 0.01, 0, false) },
    ]);
    const query: IMeshRegionContact = prepareMeshRegionContact(surface, MARGIN);
    assert.ok(throwsError(() => query.measure([0, 0, 0]), "vertex count"));
    assert.ok(
      throwsError(
        () =>
          prepareMeshRegionContact({
            ...surface,
            vertexRegions: new Int32Array(1),
          }, MARGIN),
        "one region per vertex",
      ),
    );
  });
});

interface IPiece {
  region: number;
  positions: number[];
  indices: number[];
}

const SIDES: number = 64;

/**
 * Open tube round a path in the plane z = 0, wound outward. Each station of the
 * path gives x, y and the angle by which it has turned right from +Y.
 */
function tube(path: readonly number[][], radius: number): Omit<IPiece, "region"> {
  const positions: number[] = [];
  const indices: number[] = [];
  path.forEach(([x, y, turn]: number[], ring: number): void => {
    for (let k: number = 0; k < SIDES; ++k) {
      const angle: number = (2 * Math.PI * k) / SIDES;
      const side: number = radius * AutoMovieGeometryMath.cos(angle);
      positions.push(x! + side * AutoMovieGeometryMath.cos(turn!), y! - side * AutoMovieGeometryMath.sin(turn!), radius * AutoMovieGeometryMath.sin(angle));
      if (ring === 0) continue;
      const a: number = SIDES * (ring - 1) + k;
      const b: number = SIDES * (ring - 1) + ((k + 1) % SIDES);
      indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  });
  return { positions, indices };
}

/** Square sheet of `n` by `n` cells at height `z`, facing +Z or, flipped, -Z. */
function sheet(
  n: number,
  cell: number,
  z: number,
  flipped: boolean,
): Omit<IPiece, "region"> {
  const positions: number[] = [];
  const indices: number[] = [];
  const half: number = (n * cell) / 2;
  for (let j: number = 0; j <= n; ++j)
    for (let i: number = 0; i <= n; ++i)
      positions.push(i * cell - half, j * cell - half, z);
  for (let j: number = 0; j < n; ++j)
    for (let i: number = 0; i < n; ++i) {
      const a: number = j * (n + 1) + i;
      const b: number = a + 1;
      const c: number = a + n + 1;
      const d: number = c + 1;
      if (flipped) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, d, a, d, c);
    }
  return { positions, indices };
}

/**
 * Open cone of twelve sides, tip down at height `tip` below a ring of radius
 * `radius` at height `ring`, wound outward, its axis at `axis`.
 */
function cone(
  radius: number,
  ring: number,
  tip: number,
  axis: readonly [number, number],
): Omit<IPiece, "region"> {
  const sides: number = 12;
  const positions: number[] = [axis[0], axis[1], tip];
  const indices: number[] = [];
  for (let k: number = 0; k < sides; ++k) {
    const angle: number = (2 * Math.PI * k) / sides;
    positions.push(
      axis[0] + radius * AutoMovieGeometryMath.cos(angle),
      axis[1] + radius * AutoMovieGeometryMath.sin(angle),
      ring,
    );
  }
  for (let k: number = 0; k < sides; ++k)
    indices.push(0, 1 + ((k + 1) % sides), 1 + k);
  return { positions, indices };
}

/**
 * Open cup, axis at (4, 6) millimetres: a centre `deep` below the sheet, a
 * ring of radius `inner` `shallow` below it and a rim of radius `outer` above,
 * wound outward.
 */
function cup(
  inner: number,
  shallow: number,
  deep: number,
  outer: number,
): Omit<IPiece, "region"> {
  const sides: number = 12;
  const positions: number[] = [0.004, 0.006, -deep];
  for (const [radius, z] of [
    [inner, -shallow],
    [outer, 0.005],
  ] as const)
    for (let k: number = 0; k < sides; ++k) {
      const angle: number = (2 * Math.PI * k) / sides;
      positions.push(
        0.004 + radius * AutoMovieGeometryMath.cos(angle),
        0.006 + radius * AutoMovieGeometryMath.sin(angle),
        z,
      );
    }
  const indices: number[] = [];
  for (let k: number = 0; k < sides; ++k) {
    const next: number = (k + 1) % sides;
    indices.push(0, 1 + next, 1 + k);
    indices.push(1 + k, 1 + next, 1 + sides + next);
    indices.push(1 + k, 1 + sides + next, 1 + sides + k);
  }
  return { positions, indices };
}

/** The vertex of a cup that its dented wall brings nearest to the hollow. */
const DENT: number = 16;

/**
 * Closed square cup, open at the top: `size` is half its width and half its height,
 * and the middle of its outer wall on +X is dented until it stands `past` beyond the
 * inner wall, in the hollow. Regions `outer` and `inner`, wound out of the material.
 */
function thickCup(size: number, wall: number, past: number): IMeshRegionSurface {
  const positions: number[] = [];
  for (const inset of [0, wall])
    for (const z of [inset, 2 * size])
      for (const y of [inset - size, size - inset])
        for (const x of [inset - size, size - inset]) positions.push(x, y, z);
  positions.push(size - wall - past, 0, size);
  const quads: readonly (readonly number[])[] = [
    [0, 2, 3, 1], [0, 4, 6, 2], [0, 1, 5, 4], [2, 6, 7, 3],
    [9, 11, 10, 8], [10, 14, 12, 8], [13, 15, 11, 9], [12, 13, 9, 8], [11, 15, 14, 10],
    [4, 5, 13, 12], [5, 7, 15, 13], [7, 6, 14, 15], [6, 4, 12, 14],
  ];
  return {
    positions,
    indices: [
      ...quads.flatMap(([a, b, c, d]): number[] => [a!, b!, c!, a!, c!, d!]),
      ...[1, 3, 3, 7, 7, 5, 5, 1].flatMap((v: number, k: number): number[] => k % 2 === 0 ? [v] : [v, DENT]),
    ],
    regions: ["outer", "inner"],
    vertexRegions: Int32Array.from({ length: 17 }, (_, v): number => v >= 8 && v < DENT ? 1 : 0),
  };
}

/** One surface of the pieces, regions `sheet` and `cone`. */
function join(pieces: IPiece[]): IMeshRegionSurface {
  const positions: number[] = [];
  const indices: number[] = [];
  const regions: number[] = [];
  for (const piece of pieces) {
    const offset: number = positions.length / 3;
    positions.push(...piece.positions);
    indices.push(...piece.indices.map((index: number): number => index + offset));
    for (let v: number = 0; v < piece.positions.length / 3; ++v)
      regions.push(piece.region);
  }
  return {
    positions,
    indices,
    regions: ["sheet", "cone"],
    vertexRegions: Int32Array.from(regions),
  };
}
