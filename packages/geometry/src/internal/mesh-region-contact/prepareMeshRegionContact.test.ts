import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { throwsError } from "@automovie/config";

import type { IRegionContactMeasurement } from "./IRegionContactMeasurement";
import type { IRegionContactPocket } from "./IRegionContactPocket";
import type { IMeshRegionSurface } from "./IMeshRegionSurface";
import type { IMeshRegionContact } from "./IMeshRegionContact";
import { prepareMeshRegionContact } from "./prepareMeshRegionContact";

/** Metres within which the faces of these tests touch. */
const MARGIN: number = 0.001;

describe("prepareMeshRegionContact", (): void => {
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
    function reads(depth: number): number {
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
      const [pair]: IRegionContactMeasurement["pairs"] = query.measure(posed).pairs;
      assert.ok(Math.abs(pair!.depth! - depth) < 1e-12);
      return count;
    }
    assert.equal(reads(0.024), reads(0.002));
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

  it("rejects lossy index conversion before assigning regions", (): void => {
    const surface: IMeshRegionSurface = join([
      { region: 0, ...sheet(1, 1, 0, false) },
    ]);
    for (const index of [0.5, 0x100000000, NaN])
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
      (-apart / 2) * Math.cos((Math.PI * k) / 8), 0.3 + (apart / 2) * Math.sin((Math.PI * k) / 8), (Math.PI * k) / 8,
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
      const side: number = radius * Math.cos(angle);
      positions.push(x! + side * Math.cos(turn!), y! - side * Math.sin(turn!), radius * Math.sin(angle));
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
      axis[0] + radius * Math.cos(angle),
      axis[1] + radius * Math.sin(angle),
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
        0.004 + radius * Math.cos(angle),
        0.006 + radius * Math.sin(angle),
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
