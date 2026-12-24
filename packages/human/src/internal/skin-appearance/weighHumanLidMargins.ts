import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";

/**
 * Share of the wet edge of a lid at every vertex of a rest skin.
 *
 * The edge behind the lashes is mucosa under the film of tears. It is whole on the line
 * where the lid leaves the eyeball and dry skin `DRY` in front of it.
 *
 * @reference Humanoit src/portrait/periocular.js, `wetMargin`, and pigment.js at ab8ca9cf
 *   (MIT): a wet edge that is smoother than the lid and `(1.091, 0.812, 0.83)` of its
 *   colour. Its width is ours, and the blood of the person gives its colour.
 *
 * @param positions Flat rest positions, metres.
 * @param edges Points of the back edges of all lids, metres.
 */
export function weighHumanLidMargins(positions: ArrayLike<number>, edges: readonly AutoMovieVector3Tuple[]): Float32Array {
  const out: Float32Array = new Float32Array(positions.length / 3);
  if (edges.length === 0) return out;
  const low: number[] = [0, 1, 2].map((axis: number): number =>
    edges.reduce((least: number, edge: AutoMovieVector3Tuple): number => Math.min(least, edge[axis]!), Infinity) - DRY);
  const high: number[] = [0, 1, 2].map((axis: number): number =>
    edges.reduce((most: number, edge: AutoMovieVector3Tuple): number => Math.max(most, edge[axis]!), -Infinity) + DRY);
  for (let v: number = 0; v < out.length; ++v) {
    const [x, y, z]: number[] = [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
    if (x! < low[0]! || x! > high[0]! || y! < low[1]! || y! > high[1]! || z! < low[2]! || z! > high[2]!) continue;
    let near: number = DRY;
    for (const [a, b, c] of edges) near = Math.min(near, Math.hypot(x! - a, y! - b, z! - c));
    out[v] = 1 - smoothHumanRelief(WET, DRY, near);
  }
  return out;
}

/** ESTIMATE: breadth of the edge that the film covers whole, metres. */
const WET: number = 0.0008;

/** The breadth of a lid's edge, at whose front the lashes stand, metres. */
const DRY: number = 0.002;
