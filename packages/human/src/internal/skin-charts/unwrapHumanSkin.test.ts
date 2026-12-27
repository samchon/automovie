import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinUnwrap } from "./IHumanSkinUnwrap";
import { packHumanSkinBoxes } from "./packHumanSkinBoxes";
import { unwrapHumanSkin } from "./unwrapHumanSkin";

interface ISurface {
  readonly positions: number[];
  readonly corners: number[];
}

/** A grid of `nu` by `nv` quads, closed around `u` when `wrap` is set. */
function grid(
  nu: number,
  nv: number,
  wrap: boolean,
  place: (u: number, v: number) => readonly [number, number, number],
): ISurface {
  const positions: number[] = [];
  const corners: number[] = [];
  const columns: number = wrap ? nu : nu + 1;
  for (let j: number = 0; j <= nv; ++j)
    for (let i: number = 0; i < columns; ++i) positions.push(...place(i / nu, j / nv));
  for (let j: number = 0; j < nv; ++j)
    for (let i: number = 0; i < nu; ++i) {
      const [a, b]: [number, number] = [j * columns + i, j * columns + ((i + 1) % columns)];
      corners.push(a, b, b + columns, a, b + columns, a + columns);
    }
  return { positions, corners };
}

function unwrap(surface: ISurface, size: number, texel: number, groups?: number[]): IHumanSkinUnwrap {
  const count: number = surface.positions.length / 3;
  return unwrapHumanSkin(
    surface.positions,
    surface.corners,
    Int32Array.from({ length: count }, (_: unknown, v: number): number => v),
    groups ?? new Array<number>(surface.corners.length / 3).fill(1),
    size,
    texel,
  );
}

function rest(surface: ISurface, v: number): [number, number, number] {
  return [surface.positions[3 * v]!, surface.positions[3 * v + 1]!, surface.positions[3 * v + 2]!];
}

/** Twice a triangle's area and its unit normal. */
function cross(surface: ISurface, t: number): [number, number, number, number] {
  const [a, b, c] = [0, 1, 2].map((k: number) => rest(surface, surface.corners[3 * t + k]!)) as [
    [number, number, number], [number, number, number], [number, number, number],
  ];
  const u: number[] = [0, 1, 2].map((k: number): number => b[k]! - a[k]!);
  const v: number[] = [0, 1, 2].map((k: number): number => c[k]! - a[k]!);
  const n: [number, number, number] = [
    u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!,
  ];
  const length: number = AutoMovieGeometryMath.hypot(n[0]!, n[1]!, n[2]!);
  return [length, n[0] / length, n[1] / length, n[2] / length];
}

/**
 * Check every promise of a layout without using its code: sources, order,
 * orientation, stretch, margins and that no pixel centre has two triangles.
 */
function inspect(surface: ISurface, layout: IHumanSkinUnwrap): void {
  const vertices: number = surface.positions.length / 3;
  for (let v: number = 0; v < vertices; ++v) assert.equal(layout.sources[v], v);
  assert.equal(layout.indices.length, surface.corners.length);
  assert.equal(layout.uvs.length, 2 * layout.sources.length);
  const painted: Int32Array = new Int32Array(layout.size * layout.size).fill(-1);
  for (let t: number = 0; t < surface.corners.length / 3; ++t) {
    const p: [number, number][] = [0, 1, 2].map((k: number): [number, number] => {
      const split: number = layout.indices[3 * t + k]!;
      assert.equal(layout.sources[split], surface.corners[3 * t + k]);
      return [layout.uvs[2 * split]! * layout.size, layout.uvs[2 * split + 1]! * layout.size];
    });
    for (const [x, y] of p)
      assert.ok(x >= 1.99 && y >= 1.99 && x <= layout.size - 1.99 && y <= layout.size - 1.99);
    const [a, b, c] = p as [[number, number], [number, number], [number, number]];
    const double: number = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    const [area, ...normal]: [number, number, number, number] = cross(surface, t);
    const chart: number = layout.charts.chart[t]!;
    const facing: number = [0, 1, 2].reduce(
      (sum: number, k: number): number => sum + normal[k]! * layout.charts.frames[9 * chart + 6 + k]!, 0,
    );
    // An orthogonal projection shrinks area by the cosine alone.
    const expected: number = area * facing * (layout.density[chart]! * layout.density[chart]!);
    assert.ok(facing > 1 - 0.707 - 1e-9, `triangle ${t} slant ${facing}`);
    assert.ok(Math.abs(double - expected) <= 1e-2 * expected + 1e-2, `triangle ${t} area`);
    // Strictly inside, so neighbours never both claim a shared edge.
    const [x0, x1]: [number, number] = [Math.min(a[0], b[0], c[0]), Math.max(a[0], b[0], c[0])];
    const [y0, y1]: [number, number] = [Math.min(a[1], b[1], c[1]), Math.max(a[1], b[1], c[1])];
    for (let y: number = Math.floor(y0); y <= y1; ++y)
      for (let x: number = Math.floor(x0); x <= x1; ++x) {
        const [px, py]: [number, number] = [x + 0.5, y + 0.5];
        const sides: number[] = ([[a, b], [b, c], [c, a]] as const).map(
          ([s, e]): number => (e[0] - s[0]) * (py - s[1]) - (e[1] - s[1]) * (px - s[0]),
        );
        if (!sides.every((side: number): boolean => side > 1e-3)) continue;
        assert.equal(painted[y * layout.size + x], -1, `pixel ${x},${y}`);
        painted[y * layout.size + x] = t;
      }
  }
}

test("a flat patch stays one chart at the requested texel", (): void => {
  const plane: ISurface = grid(12, 8, false, (u: number, v: number) => [0.06 * u, 0.04 * v, 0]);
  const layout: IHumanSkinUnwrap = unwrap(plane, 128, 0.001);
  inspect(plane, layout);
  assert.equal(layout.charts.count, 1);
  assert.equal(layout.sources.length, plane.positions.length / 3);
  assert.ok(Math.abs(layout.density[0]! - 1000) < 1e-9);
});

test("curved and closed surfaces split only where a projection would fold", (): void => {
  const sphere: ISurface = grid(48, 24, true, (u: number, v: number) => {
    const [phi, theta]: [number, number] = [2 * Math.PI * u, 0.05 + (Math.PI - 0.1) * v];
    return [0.1 * AutoMovieGeometryMath.sin(theta) * AutoMovieGeometryMath.cos(phi), -0.1 * AutoMovieGeometryMath.cos(theta), -0.1 * AutoMovieGeometryMath.sin(theta) * AutoMovieGeometryMath.sin(phi)];
  });
  const tube: ISurface = grid(40, 30, true, (u: number, v: number) =>
    [0.03 * AutoMovieGeometryMath.cos(2 * Math.PI * u), 0.3 * v, -0.03 * AutoMovieGeometryMath.sin(2 * Math.PI * u)]);
  const saddle: ISurface = grid(30, 30, false, (u: number, v: number) =>
    [0.2 * (u - 0.5), 0.2 * (v - 0.5), 1.5 * (((u - 0.5) * (u - 0.5)) - ((v - 0.5) * (v - 0.5))) * 0.2]);
  for (const surface of [sphere, tube, saddle]) {
    const layout: IHumanSkinUnwrap = unwrap(surface, 1024, 0.001);
    inspect(surface, layout);
    // Every chart is one connected piece of more than a few triangles.
    assert.ok(layout.charts.count <= 12, `${layout.charts.count} charts`);
  }
  // No projection sees a closed surface in fewer than two charts.
  assert.ok(unwrap(sphere, 1024, 0.001).charts.count >= 2);
});

test("a fine group keeps its texel while the rest shrinks to fit", (): void => {
  const plane: ISurface = grid(20, 10, false, (u: number, v: number) => [0.2 * u, 0.1 * v, 0]);
  const groups: number[] = Array.from({ length: 400 }, (_: unknown, t: number): number => Number(((t / 2) | 0) % 20 < 4));
  const layout: IHumanSkinUnwrap = unwrap(plane, 128, 0.001, groups);
  inspect(plane, layout);
  assert.equal(layout.charts.count, 2);
  const fine: number = layout.charts.chart[0]!;
  assert.ok(Math.abs(layout.density[fine]! - 1000) < 1e-9);
  assert.ok(layout.density[1 - fine]! < 1000 && layout.density[1 - fine]! > 400);
  // Eleven boundary vertices serve both charts.
  assert.equal(layout.sources.length, plane.positions.length / 3 + 11);
  // An image too small for the fine group doubles until it holds it.
  const grown: IHumanSkinUnwrap = unwrap(plane, 16, 0.001, groups);
  inspect(plane, grown);
  assert.ok(grown.size > 16 && Number.isSafeInteger(grown.size) && (grown.size & (grown.size - 1)) === 0, `${grown.size}`);
  assert.ok(Math.abs(grown.density[grown.charts.chart[0]!]! - 1000) < 1e-9);
});

test("triangles without area join a neighbour and one input lays out one way", (): void => {
  const plane: ISurface = grid(6, 6, false, (u: number, v: number) => [0.03 * u, 0.03 * v, 0]);
  assert.throws(() => unwrap(plane, 0, 0.001), /positive edge/u);
  const flat: ISurface = { positions: plane.positions, corners: [...plane.corners, 0, 1, 1] };
  const layout: IHumanSkinUnwrap = unwrap(flat, 64, 0.001);
  assert.equal(layout.charts.count, 1);
  assert.equal(layout.charts.chart.at(-1), 0);
  assert.deepEqual(unwrap(flat, 64, 0.001), layout);
  assert.throws(
    (): IHumanSkinUnwrap => unwrap({ positions: [0, 0, 0, 1, 0, 0], corners: [0, 1, 1] }, 64, 0.001),
    /without area/u,
  );
});

test("packed boxes never overlap and stay inside the container", (): void => {
  const widths: number[] = Array.from({ length: 60 }, (_: unknown, i: number): number => 3 + ((i * 37) % 41));
  const heights: number[] = Array.from({ length: 60 }, (_: unknown, i: number): number => 2 + ((i * 53) % 29));
  const places: Float64Array = new Float64Array(120);
  const [width, height]: [number, number] = packHumanSkinBoxes(widths, heights, places);
  const used: Uint8Array = new Uint8Array(width * height);
  widths.forEach((w: number, i: number): void => {
    for (let y: number = places[2 * i + 1]!; y < places[2 * i + 1]! + heights[i]!; ++y)
      for (let x: number = places[2 * i]!; x < places[2 * i]! + w; ++x) {
        assert.ok(x < width && y < height);
        assert.equal(used[y * width + x], 0);
        used[y * width + x] = 1;
      }
  });
});
