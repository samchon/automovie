import type { AutoMovieVector3Tuple, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { readHumanShoulderWidth } from "./readHumanShoulderWidth";

/** Closed box in [forward, up, right] metres covering trunk + shoulders. */
function shoulderBox(): { readonly positions: Float64Array; readonly indices: Uint32Array } {
  // left in [-0.25, 0.25], up in [0.8, 1.45], forward in [-0.12, 0.12]
  const corners: readonly (readonly [number, number, number])[] = [
    [-0.12, 0.8, -0.25], [0.12, 0.8, -0.25], [0.12, 1.45, -0.25], [-0.12, 1.45, -0.25],
    [-0.12, 0.8, 0.25], [0.12, 0.8, 0.25], [0.12, 1.45, 0.25], [-0.12, 1.45, 0.25],
  ];
  const tris: readonly (readonly [number, number, number])[] = [
    [0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6],
    [0, 4, 5], [0, 5, 1], [3, 2, 6], [3, 6, 7],
    [1, 5, 6], [1, 6, 2], [0, 3, 7], [0, 7, 4],
  ];
  return {
    positions: Float64Array.from(corners.flat()),
    indices: Uint32Array.from(tris.flat()),
  };
}

test("the shoulder tape follows both diagonals of the box and reuses a known back point", (): void => {
  const { positions, indices } = shoulderBox();
  const posMm: Float64Array = new Float64Array(positions.length);
  for (let i: number = 0; i < posMm.length; i += 3) {
    posMm[i] = -1000 * positions[i + 2]!;
    posMm[i + 1] = 1000 * positions[i + 1]!;
    posMm[i + 2] = 1000 * positions[i]!;
  }
  const rawCut = prepareHumanSkinContours({ positions: posMm, indices });
  let cuts: number = 0;
  const countingCut = (point: IAutoMovieVector3, normal: IAutoMovieVector3) => {
    ++cuts;
    return rawCut(point, normal);
  };
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = { hips: [0, 900, 0] };
  const stated = { biacromialBreadth: 360, cervicaleForward: -50, cervicaleHeight: 1400 };
  const counted: number = readHumanShoulderWidth({ positions, indices, joints, stated, cut: countingCut });
  const direct: number = readHumanShoulderWidth({ positions, indices, joints, stated });
  assert.equal(cuts, 3);
  assert.ok(Object.is(counted, direct));
  // The upper edge is 50 mm above cervicale. Its shoulder points are at -18.32 mm,
  // 101.68 mm ahead of the back of the box. The tape touches only the three landmarks.
  const expected: number = 2 * Math.sqrt(180 * 180 + 50 * 50 + 101.68 * 101.68);
  assert.ok(Math.abs(counted - expected) < 1e-9, `${counted} for ${expected}`);
  cuts = 0;
  const neckBack: IAutoMovieVector3 = { x: 0, y: 1400, z: -120 };
  const reused = readHumanShoulderWidth({ positions, indices, joints, stated, cut: countingCut, neckBack });
  assert.equal(cuts, 2);
  assert.equal(reused, direct);
});
