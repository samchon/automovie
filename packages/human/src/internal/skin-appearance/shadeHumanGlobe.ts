import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";

/**
 * Shade an eyeball by the lids that lie on it.
 *
 * The lids, their lashes and the film between them and the ball keep light from the
 * white, far down from the upper lid and a little way up from the lower one. The
 * corners lie deepest and glow red from the tissue around them. The shade is made for
 * the open eye at rest and turns with the ball, as the upper lid nearly does.
 *
 * @reference Humanoit src/portrait/cornea.js at ab8ca9cf (MIT), `optics` and `margins`:
 *   the reaches, the depths and the tint of the corners, ported. It reads the lids anew
 *   in every pose.
 *
 * @param positions Vertices of the ball about its centre, metres, looking along +X.
 * @param centre Its middle in the rest figure, metres.
 * @param lids Back edges of both lids in either order, points in the rest figure
 *   from one corner of the eye to the other.
 * @returns Three factors per vertex.
 */
export function shadeHumanGlobe(
  positions: ArrayLike<number>,
  centre: AutoMovieVector3Tuple,
  lids: readonly (readonly AutoMovieVector3Tuple[])[],
): Float32Array {
  const lines: readonly ILine[] = lids.map((line: readonly AutoMovieVector3Tuple[]): ILine =>
    line.map(([, y, z]: AutoMovieVector3Tuple): readonly [number, number] => [1000 * (z - centre[2]), 1000 * (y - centre[1])])
      .sort((a, b): number => a[0] - b[0]));
  const [left, right]: number[] = [
    Math.min(...lines.map((line: ILine): number => line[0]![0])),
    Math.max(...lines.map((line: ILine): number => line[line.length - 1]![0])),
  ];
  // The inner corner is the one nearer to the middle of the face.
  const inner: number = centre[2] > 0 ? left! : right!;
  const outer: number = centre[2] > 0 ? right! : left!;
  const out: Float32Array = new Float32Array(positions.length);
  for (let at: number = 0; at < out.length; at += 3) {
    const y: number = 1000 * positions[at + 1]!;
    const z: number = 1000 * positions[at + 2]!;
    const across: number = Math.min(1, Math.max(0, (z - inner) / (outer - inner)));
    const place: number = inner + across * (outer - inner);
    const heights: readonly number[] = lines.map((line: ILine): number => read(line, place));
    const above: number = Math.max(...heights) - y - UPPER;
    const below: number = y - Math.min(...heights) - LOWER;
    const open: number = smoothHumanRelief(0.02, 0.31, across) * (1 - smoothHumanRelief(0.76, 1, across));
    const contact: number = (0.16 + 0.84 * smoothHumanRelief(-0.6, 4.8, above)) *
      (0.33 + 0.67 * smoothHumanRelief(-0.13, 1.87, below)) * (0.47 + 0.53 * open);
    for (let c: number = 0; c < 3; ++c) out[at + c] = Math.min(1, contact * (CORNER[c]! + open * (1 - CORNER[c]!)));
  }
  return out;
}

/** Points of one lid, to the wearer's right and up, millimetres. */
type ILine = readonly (readonly [number, number])[];

/** Height of a lid at a place across the eye. */
function read(line: ILine, place: number): number {
  let i: number = 1;
  while (i < line.length - 1 && line[i]![0] < place) ++i;
  const [a, b]: (readonly [number, number])[] = [line[i - 1]!, line[i]!];
  const t: number = b![0] === a![0] ? 0 : Math.min(1, Math.max(0, (place - a![0]) / (b![0] - a![0])));
  return a![1] + t * (b![1] - a![1]);
}

/** How far the film reaches down from the upper lid, millimetres. */
const UPPER: number = 0.31;

/** How far it reaches over the lower lid, millimetres. */
const LOWER: number = -0.07;

/** Tint of the light in the corners. */
const CORNER: readonly [number, number, number] = [1.23, 0.77, 0.74];
