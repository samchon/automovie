import type { IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConvexSupportLoft } from "./AutoMovieGeometryConvexSupportLoft";

describe("AutoMovieGeometryConvexSupportLoft", (): void => {
  test("refines only the curved span at a shared face error bound", () => {
    for (const n of [8, 16]) {
      const tolerance = 0.75 / (n * n);
      const result = AutoMovieGeometryConvexSupportLoft.realize({
        loft: {
          planes: [
            { id: "east", normal: [1, 0] }, { id: "north", normal: [0, 1] },
            { id: "west", normal: [-1, 0] }, { id: "south", normal: [0, -1] },
          ],
          spans: [0, 1].map((start) => ({
            interval: { lowerY: start, upperY: start + 1 },
            offsets: [
              start === 0 ? [1, 2, 2, 1] : [1, 1, 1, 1],
              [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1],
            ],
          })),
        },
        topologyDomain: "two-spans", tolerance, maxPlanes: 4,
        maxEvents: 0, maxCells: 4 * (n + 1), maxVertices: 8 * (n + 3),
      });
      assert.ok(result.success);
      const { mesh, events } = result.value;
      assert.equal(events, 0);
      assert.ok(mesh.positions.length / 3 <= 8 * (n + 3));
      const east = (y: number): number => y < 1 ? 1 + 3 * y * (1 - y) : 1;
      const ys = new Set<number>();
      for (let at = 0; at < mesh.positions.length; at += 3) {
        const x = mesh.positions[at]!, y = mesh.positions[at + 1]!;
        assert.equal(x, x < 0 ? -1 : east(y));
        ys.add(y);
      }
      const verify = (rows: number[]): void => {
        for (let i = 1; i < rows.length; ++i) {
          const a = rows[i - 1]!, b = rows[i]!;
          assert.ok(Math.abs(east((a + b) / 2) - (east(a) + east(b)) / 2) <= tolerance);
        }
      };
      verify([...ys].sort((a, b) => a - b));
      const uniform = Array.from({ length: 2 * n + 1 }, (_, i) => i / n);
      verify(uniform);
      assert.ok(8 * uniform.length > 8 * (n + 3));
    }
  });

  test("distinguishes an inactive support from a double contact and two crossings", () => {
    const step = Number.EPSILON * 2;
    for (const shift of [step, 0, -step]) {
      // At (2,1) the oblique support is exactly 2. Its excess is
      // 3(t - 1/2)^2 + shift, with two, one or no real roots.
      const value = AutoMovieGeometryConvexSupportLoft.realize({
        loft: {
          planes: [
            { id: "east", normal: [1, 0] }, { id: "cut", normal: [0.6, 0.8] },
            { id: "north", normal: [0, 1] }, { id: "west", normal: [-1, 0] },
            { id: "south", normal: [0, -1] },
          ],
          spans: [{ interval: { lowerY: 0, upperY: 1 }, offsets: [
            [2, 2, 2, 2], [2.75 + shift, 1.75 + shift, 1.75 + shift, 2.75 + shift],
            [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1],
          ] }],
        },
        topologyDomain: "corner", tolerance: 0.001, maxPlanes: 5,
        maxEvents: shift > 0 ? 0 : 2, maxCells: 256, maxVertices: 2048,
      });
      assert.ok(value.success, JSON.stringify(value.success ? [] : value.errors));
      assert.equal(value.value.events, shift > 0 ? 0 : shift === 0 ? 1 : 2);
    }
  });

  test("admits the active pair at the sine limit and rejects a weaker pair", () => {
    const sine = 1 / 1024;
    const cosine = Math.sqrt(1 - sine * sine);
    for (const limit of [sine - Number.EPSILON, sine, sine + Number.EPSILON]) {
      const value = AutoMovieGeometryConvexSupportLoft.realize({
        loft: {
          planes: [
            { id: "p", normal: [1, 0] }, { id: "q", normal: [cosine, sine] },
            { id: "r", normal: [-1, 0] }, { id: "s", normal: [-cosine, -sine] },
          ],
          spans: [{ interval: { lowerY: 0, upperY: 1 }, offsets: [
            [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1],
          ] }],
        },
        topologyDomain: "narrow", tolerance: 0.001, minimumDirectionSine: limit,
        maxPlanes: 4, maxEvents: 0, maxCells: 4, maxVertices: 32,
      });
      assert.equal(value.success, limit <= sine);
      if (!value.success) assert.match(value.errors[0]!.reason, /weak-support-boundary/);
      else assert.equal(value.value.mesh.indices!.length, 24);
    }
  });

  test("verifies ConvexSupportLoft.isValidControls and realize across scales, frames and refusals", (): void => {
    const validControls: IAutoMovieRealizeConvexSupportLoft.IControls = {
      tolerance: 1e-6,
      maxPlanes: 4,
      maxEvents: 0,
      maxCells: 16,
      maxVertices: 64,
      minimumDirectionSine: 1e-6,
    };
    assert.equal(AutoMovieGeometryConvexSupportLoft.isValidControls(validControls), true);
    // Refusals on controls: no tolerance, a fractional budget, a direction sine of one.
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({ ...validControls, tolerance: 0 }),
      false,
    );
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({
        ...validControls,
        maxPlanes: 4.5,
      }),
      false,
    );
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({
        ...validControls,
        minimumDirectionSine: 1,
      }),
      false,
    );

    for (const scale of [0.25, 4]) {
      const input: IAutoMovieRealizeConvexSupportLoft.IInput = {
        loft: {
          planes: [
            { id: "px", normal: [1, 0] },
            { id: "pz", normal: [0, 1] },
            { id: "nx", normal: [-1, 0] },
            { id: "nz", normal: [0, -1] },
          ],
          spans: [
            {
              interval: { lowerY: scale, upperY: 4 * scale },
              offsets: [
                [2 * scale, 2 * scale, 2 * scale, 2 * scale],
                [scale, scale, scale, scale],
                [scale, scale, scale, scale],
                [scale, scale, scale, scale],
              ],
            },
          ],
        },
        topologyDomain: `prism-${scale}`,
        tolerance: 1e-6 * scale,
        maxPlanes: 4,
        maxEvents: 0,
        maxCells: 16,
        maxVertices: 64,
        minimumDirectionSine: 1e-6,
      };
      const realized = AutoMovieGeometryConvexSupportLoft.realize(input);
      assert.equal(realized.success, true);
      if (realized.success) assert.equal(realized.value.mesh.indices!.length / 3, 8);

      const extent = (positions: ArrayLike<number>): number[][] =>
        [0, 1, 2].map((axis) => {
          const values = Array.from(positions).filter((_, i) => i % 3 === axis).map((value) => value / scale);
          return [Math.min(...values), Math.max(...values)];
        });
      assert.deepEqual(extent(realized.value.mesh.positions), [[-1, 2], [1, 4], [-1, 1]]);

      // Rotated authored frame along +X.
      const rotated = AutoMovieGeometryConvexSupportLoft.realize({
        ...input,
        frames: [
          { origin: [0, 0, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] },
          { origin: [3 * scale, 0, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] },
        ],
      });
      assert.equal(rotated.success, true);
      assert.deepEqual(extent(rotated.value.mesh.positions), [[0, 3], [-2, 1], [-1, 1]]);

      // Refusal: unbounded plane directions (all in one half-plane).
      const unbounded = AutoMovieGeometryConvexSupportLoft.realize({
        ...input,
        loft: {
          ...input.loft,
          planes: [
            { id: "a", normal: [1, 0] },
            { id: "b", normal: [1, 0.5] },
            { id: "c", normal: [1, 1] },
            { id: "d", normal: [0.5, 1] },
          ],
        },
      });
      assert.equal(unbounded.success, false);
    }
  });

  test("refuses non-finite/out-of-domain controls and verifies curved support envelope residual, transitions and edit/undo parity", (): void => {
    const valid: IAutoMovieRealizeConvexSupportLoft.IControls = {
      tolerance: 1e-4,
      maxPlanes: 8,
      maxEvents: 32,
      maxCells: 64,
      maxVertices: 512,
      minimumDirectionSine: 1e-6,
    };
    for (const invalid of [
      { ...valid, tolerance: NaN },
      { ...valid, tolerance: Infinity },
      { ...valid, tolerance: -1e-4 },
      { ...valid, maxEvents: -1 },
      { ...valid, maxCells: 0 },
      { ...valid, maxVertices: 0 },
      { ...valid, minimumDirectionSine: 0 },
      { ...valid, minimumDirectionSine: -0.1 },
      { ...valid, minimumDirectionSine: NaN },
    ] satisfies IAutoMovieRealizeConvexSupportLoft.IControls[]) {
      assert.equal(AutoMovieGeometryConvexSupportLoft.isValidControls(invalid), false);
    }

    // Curved cubic support offsets with a diagonal 5th plane that becomes active mid-span.
    const s2 = Math.SQRT1_2;
    const makeCurved = (bulge: number): IAutoMovieRealizeConvexSupportLoft.IInput => ({
      loft: {
        planes: [
          { id: "px", normal: [1, 0] },
          { id: "diag", normal: [s2, s2] },
          { id: "pz", normal: [0, 1] },
          { id: "nx", normal: [-1, 0] },
          { id: "nz", normal: [0, -1] },
        ],
        spans: [
          {
            interval: { lowerY: 0, upperY: 4 },
            offsets: [
              [1, 1 + bulge, 1 + bulge, 1],
              [1.6, 1.1, 1.1, 1.6],
              [1, 1 + bulge, 1 + bulge, 1],
              [1, 1, 1, 1],
              [1, 1, 1, 1],
            ],
          },
        ],
      },
      topologyDomain: "curved-chamfer",
      tolerance: 1e-2,
      maxPlanes: 8,
      maxEvents: 32,
      maxCells: 128,
      maxVertices: 512,
      minimumDirectionSine: 1e-6,
    });

    const evalBezier = (c: readonly [number, number, number, number], t: number): number => {
      const u = 1 - t;
      return u * u * u * c[0] + 3 * u * u * t * c[1] + 3 * u * t * t * c[2] + t * t * t * c[3];
    };

    const baseInput = makeCurved(0.5);
    const base = AutoMovieGeometryConvexSupportLoft.realize(baseInput);
    assert.equal(base.success, true);
    const pos = base.value.mesh.positions;
    const planes = baseInput.loft.planes;
    const offsets = baseInput.loft.spans[0]!.offsets;
    // Every emitted vertex must satisfy every half-space h(y) within tolerance and touch at least one plane.
    for (let i: number = 0; i < pos.length; i += 3) {
      const x = pos[i]!, y = pos[i + 1]!, z = pos[i + 2]!;
      const t = y / 4;
      let maxSigned = -Infinity;
      for (let p = 0; p < planes.length; ++p) {
        const [nx, nz] = planes[p]!.normal;
        const h = evalBezier(offsets[p]!, t);
        const signed = nx * x + nz * z - h;
        assert.ok(signed <= baseInput.tolerance + 1e-9, `vertex outside plane ${p}: ${signed}`);
        if (signed > maxSigned) maxSigned = signed;
      }
      assert.ok(Math.abs(maxSigned) <= baseInput.tolerance + 1e-9, `surface residual ${maxSigned}`);
    }

    // Edit -> undo parity against fresh realization.
    const edited = AutoMovieGeometryConvexSupportLoft.realize(makeCurved(0.8));
    assert.equal(edited.success, true);
    assert.notDeepEqual(edited.value.mesh.positions, base.value.mesh.positions);
    const restored = AutoMovieGeometryConvexSupportLoft.realize(makeCurved(0.5));
    assert.equal(restored.success, true);
    assert.deepEqual(restored.value.mesh.positions, base.value.mesh.positions);
    assert.deepEqual(restored.value.mesh.indices, base.value.mesh.indices);
  });
});
