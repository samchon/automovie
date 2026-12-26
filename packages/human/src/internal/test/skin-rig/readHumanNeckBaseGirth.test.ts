import { AutoMovieGeometryMath, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { readHumanNeckBaseGirth } from "./readHumanNeckBaseGirth";

/**
 * Build an axisymmetric neck cylinder above `shoulderY` that flares into wide
 * shoulders below `shoulderY`, in millimetres [left, up, forward].
 */
function buildNeckWithShoulderFlare(opts: {
  readonly neckRadius: number;
  readonly shoulderRadius: number;
  readonly shoulderY: number;
}): { readonly positions: Float64Array; readonly indices: Uint32Array } {
  const { neckRadius, shoulderRadius, shoulderY } = opts;
  const levels: readonly (readonly [y: number, rx: number, rz: number])[] = [
    [shoulderY - 120, shoulderRadius, neckRadius * 1.1],
    [shoulderY - 40, shoulderRadius, neckRadius * 1.05],
    [shoulderY, neckRadius, neckRadius],
    [shoulderY + 80, neckRadius, neckRadius],
  ];
  const segs: number = 48;
  const positions: number[] = [];
  for (const [y, rx, rz] of levels) {
    for (let i: number = 0; i < segs; ++i) {
      const a: number = (i * 2 * Math.PI) / segs;
      positions.push(
        rx * AutoMovieGeometryMath.cos(a),
        y,
        rz * AutoMovieGeometryMath.sin(a),
      );
    }
  }
  const indices: number[] = [];
  for (let r: number = 0; r + 1 < levels.length; ++r) {
    for (let i: number = 0; i < segs; ++i) {
      const a: number = r * segs + i;
      const b: number = r * segs + ((i + 1) % segs);
      const c: number = (r + 1) * segs + i;
      const d: number = (r + 1) * segs + ((i + 1) % segs);
      indices.push(a, b, d, a, d, c);
    }
  }
  return { positions: Float64Array.from(positions), indices: Uint32Array.from(indices) };
}

describe("readHumanNeckBaseGirth", (): void => {
  test("recovers the exact cylinder circumference and avoids slicing wide shoulder flare", (): void => {
    const neckRadius: number = 55; // 2*pi*55 = 345.58 mm
    const shoulderY: number = 1400;
    const { positions, indices } = buildNeckWithShoulderFlare({
      neckRadius,
      shoulderRadius: 180,
      shoulderY,
    });
    const cut = prepareHumanSkinContours({ positions, indices });

    // Level landmarks on the cylinder give exact 2 * pi * R.
    const levelGirth: number = readHumanNeckBaseGirth({
      cut,
      neckBack: { x: 0, y: shoulderY + 20, z: -neckRadius },
      neckFront: { x: 0, y: shoulderY + 20, z: neckRadius },
      sideNeckCenter: { x: 0, y: shoulderY + 20, z: 0 },
    });
    const exactCircle: number = 2 * Math.PI * neckRadius;
    assert.ok(
      Math.abs(levelGirth - exactCircle) <= 1.5,
      `expected ~${exactCircle.toFixed(1)}, got ${levelGirth.toFixed(1)}`,
    );

    // Saddle landmarks: cervicale at 1405, sideNeck at 1402 (above flare), suprasternale at 1340.
    // A single flat oblique plane through neckBack and neckFront drops to y = 1372 on the sides
    // and slices the 180 mm-wide shoulders, whereas the ISO 8559-1 5.3.3 two-half-plane saddle
    // stays bounded laterally to the neck width.
    const neckBack: IAutoMovieVector3 = { x: 0, y: 1405, z: -neckRadius };
    const neckFront: IAutoMovieVector3 = { x: 0, y: 1340, z: neckRadius * 1.07 };
    const saddleGirth: number = readHumanNeckBaseGirth({
      cut,
      neckBack,
      neckFront,
      sideNeckCenter: { x: 0, y: 1402, z: 0 },
    });
    const left: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const flatMid: IAutoMovieVector3 = V.scale(V.add(neckBack, neckFront), 0.5);
    const flatUp: IAutoMovieVector3 = V.normalize(V.cross(V.subtract(neckFront, neckBack), left));
    const flatFront: IAutoMovieVector3 = V.normalize(V.subtract(neckFront, neckBack));
    const flatTape = findHumanSkinTape(cut(flatMid, flatUp), flatMid, { left, front: flatFront, up: flatUp });
    assert.ok(flatTape !== null);
    assert.ok(
      saddleGirth > exactCircle && saddleGirth < flatTape.girth - 100,
      `expected saddle (${saddleGirth.toFixed(1)}) far below shoulder-slicing flat oblique plane (${flatTape.girth.toFixed(1)})`,
    );
  });
});
