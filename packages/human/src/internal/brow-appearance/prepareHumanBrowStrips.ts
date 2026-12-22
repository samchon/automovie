import type { IAutoMovieMeshMorphTarget, IAutoMovieQuaternion } from "@automovie/interface";

import { HUMAN_BROW_ATLAS } from "../hair-material/HUMAN_BROW_ATLAS";
import { HUMAN_BROW_STRIP } from "./HUMAN_BROW_STRIP";
import type { IHumanBrowDraw } from "./IHumanBrowDraw";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import type { IHumanBrowStrips } from "./IHumanBrowStrips";
import type { IHumanBrowSupport } from "./IHumanBrowSupport";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";
import { bindHumanBrowStrips } from "./bindHumanBrowStrips";
import { clearHumanBrowStrips } from "./clearHumanBrowStrips";
import { layoutHumanBrowStrips } from "./layoutHumanBrowStrips";
import { placeHumanBrowStrips } from "./placeHumanBrowStrips";

/**
 * Build the hair strips of one brow on the rest skin.
 *
 * The steps of `bind_brows` in CharBaby's blender/brow_attachment.py at
 * 047e164d (MIT, Copyright (c) 2026 charbaby contributors): lay the strips
 * out, bind them to the foremost skin, then lift them clear of it in every
 * checked expression. Each strip takes its own band of the side's image, as
 * `_remap` in blender/brow_atlas.py assigns them.
 *
 * @param surface Rest skin.
 * @param targets Shapes of that skin.
 * @param line Middle line of the side.
 * @param side The wearer's side.
 * @param thickness Authored factor on the brow's height.
 */
export function prepareHumanBrowStrips(
  surface: Pick<IHumanBrowSurface, "indices" | "positions">,
  targets: readonly IAutoMovieMeshMorphTarget[],
  line: IHumanBrowLine,
  side: "left" | "right",
  thickness: number,
): IHumanBrowStrips {
  const { positions, indices }: typeof surface = surface;
  const { layers, rows, columns }: typeof HUMAN_BROW_STRIP = HUMAN_BROW_STRIP;
  const count: number = layers * rows * columns;
  const sign: number = side === "right" ? 1 : -1;
  const support: IHumanBrowSupport = bindHumanBrowStrips(
    surface,
    layoutHumanBrowStrips(line, thickness),
    sign,
    line.front,
  );
  const lift: Float64Array = clearHumanBrowStrips(
    positions,
    indices,
    targets,
    (posed: ArrayLike<number>): Float64Array => {
      const out: Float64Array = new Float64Array(3 * count);
      placeHumanBrowStrips(support, posed, out);
      return out;
    },
  );
  const offsets: Float64Array = support.offsets.slice();
  lift.forEach((amount: number, vertex: number): void => {
    offsets[3 * vertex]! += amount;
  });
  const lifted: IHumanBrowSupport = { ...support, offsets };

  const { height, band, pad }: typeof HUMAN_BROW_ATLAS = HUMAN_BROW_ATLAS;
  const uvs: Float32Array = new Float32Array(2 * count);
  const faces: number[] = [];
  for (let layer: number = 0; layer < layers; ++layer) {
    const first: number = (layer * band + pad + 0.5) / (2 * height);
    const last: number = ((layer + 1) * band - pad - 0.5) / (2 * height);
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column) {
        const a: number = (layer * rows + row) * columns + column;
        uvs[2 * a] = column / (columns - 1);
        uvs[2 * a + 1] = first + (last - first) * row / (rows - 1);
        if (row === rows - 1 || column === columns - 1) continue;
        const b: number = a + 1;
        const c: number = b + columns;
        const d: number = a + columns;
        // Columns run outward, so the two sides wind in opposite orders.
        if (sign > 0) faces.push(a, c, b, a, d, c);
        else faces.push(a, b, c, a, c, d);
      }
  }
  const triangles: Uint32Array = Uint32Array.from(faces);
  return {
    count,
    vertices: Uint32Array.from(new Set(support.corners)).sort(),
    corners: support.corners,
    weights: support.weights,
    uvs,
    indices: triangles,
    sample(
      posed: ArrayLike<number>,
      out: IHumanBrowDraw = {
        positions: new Float32Array(3 * count),
        normals: new Float32Array(3 * count),
      },
      turn?: IAutoMovieQuaternion,
    ): IHumanBrowDraw {
      placeHumanBrowStrips(lifted, posed, out.positions, turn);
      writeNormals(out, triangles);
      return out;
    },
  };
}

/** Smooth each strip's normals over its triangles, weighted by area. */
function writeNormals(draw: IHumanBrowDraw, indices: Uint32Array): void {
  const { positions: p, normals: n }: IHumanBrowDraw = draw;
  n.fill(0);
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const ux: number = p[b]! - p[a]!;
    const uy: number = p[b + 1]! - p[a + 1]!;
    const uz: number = p[b + 2]! - p[a + 2]!;
    const vx: number = p[c]! - p[a]!;
    const vy: number = p[c + 1]! - p[a + 1]!;
    const vz: number = p[c + 2]! - p[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    n[a]! += nx;
    n[a + 1]! += ny;
    n[a + 2]! += nz;
    n[b]! += nx;
    n[b + 1]! += ny;
    n[b + 2]! += nz;
    n[c]! += nx;
    n[c + 1]! += ny;
    n[c + 2]! += nz;
  }
  for (let i: number = 0; i < n.length; i += 3) {
    const length: number = Math.hypot(n[i]!, n[i + 1]!, n[i + 2]!);
    // Detect overflow from accumulating triangle normals.
    if (length <= 0 || length === Infinity)
      throw new Error("Degenerate posed brow strip");
    n[i]! /= length;
    n[i + 1]! /= length;
    n[i + 2]! /= length;
  }
}
