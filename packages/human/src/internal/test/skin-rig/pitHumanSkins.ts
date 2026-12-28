import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";

/** A straight piece of a level cut, from one point to another, each told by its way to the left and its depth to the front. */
type Piece = readonly [from: readonly [out: number, ahead: number], to: readonly [out: number, ahead: number]];

/**
 * Depth of the deepest groove that a level cut through skins which run into each other shows in front or behind, under a straight edge laid
 * over it, in millimetres.
 *
 * @param sign 1 in front and -1 behind.
 * @param range Ways to the left between which the edge may lie.
 */
export function pitHumanSkins(
  skins: readonly IHumanSkinSketch["rows"][], height: number, sign: 1 | -1, [from, to]: readonly [number, number],
): number {
  const pieces: readonly Piece[] = skins.flatMap((rows) => cutLevel(rows, height));
  const outline: (readonly [out: number, depth: number])[] = [];
  for (let out: number = from; out <= to; out += STEP) {
    const met: number[] = pieces.flatMap(([[a, start], [b, end]]) =>
      (a <= out === b <= out ? [] : [sign * (start + (end - start) * (out - a) / (b - a))]));
    if (met.length) outline.push([out, Math.max(...met)]);
  }
  return Math.max(0, ...outline.flatMap(([out, depth], i) => outline.slice(0, i).flatMap(([a, start]) =>
    outline.slice(i + 1).map(([b, end]) => start + (end - start) * (out - a) / (b - a) - depth))));
}

/** Millimetres between two readings. */
const STEP: number = 5;

/** Each cell of the grid in two triangles, and what the level cuts from them. */
function cutLevel(rows: IHumanSkinSketch["rows"], height: number): Piece[] {
  return rows.slice(1).flatMap((row, i) => row.flatMap((far, k): Piece[] => {
    const next: number = (k + 1) % row.length;
    const [near, beside, across]: AutoMovieVector3Tuple[] = [rows[i]![k]!, rows[i]![next]!, row[next]!];
    return [[near!, beside!, across!], [near!, across!, far]].flatMap((corners): Piece[] => {
      const met = corners.flatMap((a, j) => {
        const b: AutoMovieVector3Tuple = corners[(j + 1) % 3]!;
        if (a[1] < height === b[1] < height) return [];
        const share: number = (height - a[1]) / (b[1] - a[1]);
        return [[a[0] + share * (b[0] - a[0]), a[2] + share * (b[2] - a[2])] as const];
      });
      return met.length === 2 ? [[met[0]!, met[1]!]] : [];
    });
  }));
}
