import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanConstruction,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanEyeLoft } from "./humanEyeLoft";
import type { IHumanEyeGlobeSection } from "./IHumanEyeGlobeSection";
import { reflectHumanMeshPiece } from "./reflectHumanMeshPiece";

describe("reflectHumanMeshPiece", () => {
  test("negates z bit for bit, swaps the winding and carries the rest", () => {
    const piece: IAutoMovieHumanConstruction.IPiece = {
      name: "globe",
      positions: [1.5, -2.25, 3.75, 0.5, 0.25, -0, -0.75, 1.125, -0.5],
      indices: [0, 1, 2, 2, 1, 0],
      diagnostics: ["node (contract): detail"],
    };
    const twin: IAutoMovieHumanConstruction.IPiece = reflectHumanMeshPiece(
      piece,
      "globe.mirror",
    );
    assert.strictEqual(twin.name, "globe.mirror");
    assert.deepEqual(twin.positions, [1.5, -2.25, -3.75, 0.5, 0.25, 0, -0.75, 1.125, 0.5]);
    twin.positions.forEach((value: number, i: number): void => {
      if (i % 3 === 2)
        assert.ok(
          Object.is(value, piece.positions[i]! === 0 ? 0 : -piece.positions[i]!),
          "z bit-exact",
        );
      else assert.ok(Object.is(value, piece.positions[i]!), "x/y bit-exact");
    });
    // A signed zero normalizes to +0.
    assert.ok(Object.is(piece.positions[5], -0));
    assert.ok(Object.is(twin.positions[5], 0));
    assert.deepEqual(twin.indices, [0, 2, 1, 2, 0, 1]);
    assert.deepEqual(twin.diagnostics, piece.diagnostics);
    assert.notStrictEqual(twin.diagnostics, piece.diagnostics);
    // The source piece is untouched.
    assert.deepEqual(piece.positions, [1.5, -2.25, 3.75, 0.5, 0.25, -0, -0.75, 1.125, -0.5]);
    assert.deepEqual(piece.indices, [0, 1, 2, 2, 1, 0]);
  });

  test("keeps every triangle counter-clockwise seen from outside", () => {
    // A tetrahedron with outward orientation about its centre.
    const centre: readonly number[] = [0.25, 0.5, 1.25];
    const apex = [
      [1.25, 0.5, 1.25],
      [-0.75, 1.5, 1.25],
      [-0.75, -0.5, 2.25],
      [-0.75, -0.5, 0.25],
    ];
    const piece: IAutoMovieHumanConstruction.IPiece = {
      name: "tetra",
      positions: apex.flat(),
      indices: [0, 1, 2, 0, 3, 1, 0, 2, 3, 1, 3, 2],
      diagnostics: [],
    };
    const outward = (
      positions: readonly number[],
      indices: readonly number[],
      middle: readonly number[],
    ): void => {
      for (let t = 0; t < indices.length; t += 3) {
        const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!].map(
          (v: number): readonly number[] => positions.slice(3 * v, 3 * v + 3),
        );
        const ux = b[0]! - a[0]!;
        const uy = b[1]! - a[1]!;
        const uz = b[2]! - a[2]!;
        const vx = c[0]! - a[0]!;
        const vy = c[1]! - a[1]!;
        const vz = c[2]! - a[2]!;
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const dot =
          nx * (a[0]! - middle[0]!) +
          ny * (a[1]! - middle[1]!) +
          nz * (a[2]! - middle[2]!);
        assert.ok(dot > 0, `triangle ${t / 3} faces outward`);
      }
    };
    outward(piece.positions, piece.indices, centre);
    const twin: IAutoMovieHumanConstruction.IPiece = reflectHumanMeshPiece(piece, "tetra.mirror");
    // The reflected mesh is outward about the reflected centre.
    outward(twin.positions, twin.indices, [centre[0]!, centre[1]!, -centre[2]!]);
  });

  test("the reflected globe reproduces the twin's own realization within rounding", () => {
    // Rotational globe sections on a tilted gaze axis, asymmetric along the
    // meridian so no axis-aligned or symmetric degeneracy hides a wall.
    const cx = Math.cos(0.31);
    const sx = Math.sin(0.31);
    const cz = Math.cos(0.17);
    const sz = Math.sin(0.17);
    const gaze: IAutoMovieHumanSegmentFrame = {
      origin: [3.1, -1.7, 33.5],
      axes: [
        [cz, sz * cx, sz * sx],
        [-sz, cz * cx, cz * sx],
        [0, -sx, cx],
      ],
    };
    const shape: IHumanEyeGlobeSection[] = [
      { station: 0, upper: 0.4, lower: 0.4, lateral: 0.4, medial: 0.4 },
      { station: 4.5, upper: 5.3, lower: 5.3, lateral: 5.3, medial: 5.3 },
      { station: 9.5, upper: 8.6, lower: 8.6, lateral: 8.6, medial: 8.6 },
      { station: 14, upper: 9.8, lower: 9.8, lateral: 9.8, medial: 9.8 },
      { station: 19, upper: 7.1, lower: 7.1, lateral: 7.1, medial: 7.1 },
      { station: 24, upper: 0.6, lower: 0.6, lateral: 0.6, medial: 0.6 },
    ];
    const realize = (side: 1 | -1): IAutoMovieHumanConstruction.IPiece => {
      const name: string = side === 1 ? "globe" : "globe.mirror";
      const loft = humanEyeLoft(name, gaze, gaze.origin, side, shape);
      const eye: IAutoMovieConstructionRealization.IRealization =
        AutoMovieGeometryConstruction.realize(
          { name, root: { type: "source", name, source: name } },
          { chord: 0.001, sources: new Map([[name, loft]]) },
        );
      return {
        name,
        positions: Array.from(eye.mesh.positions),
        indices: Array.from(eye.mesh.indices),
        diagnostics: [],
      };
    };
    const piece: IAutoMovieHumanConstruction.IPiece = realize(1);
    const independent: IAutoMovieHumanConstruction.IPiece = realize(-1);
    const twin: IAutoMovieHumanConstruction.IPiece = reflectHumanMeshPiece(piece, "globe.mirror");
    assert.strictEqual(twin.positions.length, independent.positions.length);
    assert.strictEqual(twin.indices.length, independent.indices.length);
    // Bitwise parity is impossible: the twin's meshing walks its section in
    // the reflected frame and libm's sine and cosine do not commute exactly
    // with the negation. Measured departure on the production profile is one
    // ULP — ~4e-19 at these magnitudes — on about half the vertices; the
    // 1e-12 ceiling records that wall with three orders of headroom, in
    // whatever unit the realization emits.
    const TOLERANCE: number = 1e-12;
    const used: boolean[] = new Array<boolean>(twin.positions.length / 3).fill(false);
    const correspondence: number[] = new Array<number>(used.length).fill(-1);
    for (let i = 0; i < independent.positions.length / 3; i++) {
      const mx = independent.positions[3 * i]!;
      const my = independent.positions[3 * i + 1]!;
      const mz = independent.positions[3 * i + 2]!;
      let best = -1;
      let bestD = Infinity;
      for (let j = 0; j < used.length; j++) {
        if (used[j]) continue;
        const d =
          Math.abs(twin.positions[3 * j]! - mx) +
          Math.abs(twin.positions[3 * j + 1]! - my) +
          Math.abs(twin.positions[3 * j + 2]! - mz);
        if (d < bestD) {
          bestD = d;
          best = j;
        }
      }
      assert.ok(
        bestD < TOLERANCE,
        `mirror vertex ${i} departs from the reflection by ${bestD}`,
      );
      used[best] = true;
      correspondence[i] = best;
    }
    // Through the vertex correspondence the twin triangulates identically.
    const triangles = new Set<string>();
    for (let t = 0; t < twin.indices.length; t += 3)
      triangles.add(
        [twin.indices[t]!, twin.indices[t + 1]!, twin.indices[t + 2]!]
          .sort((a, b) => a - b)
          .join("."),
      );
    for (let t = 0; t < independent.indices.length; t += 3) {
      const key = [
        correspondence[independent.indices[t]!]!,
        correspondence[independent.indices[t + 1]!]!,
        correspondence[independent.indices[t + 2]!]!,
      ]
        .sort((a, b) => a - b)
        .join(".");
      assert.ok(triangles.has(key), `mirror triangle ${t / 3} triangulated alike`);
    }
  });
});
